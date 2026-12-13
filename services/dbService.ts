import type { GalleryImage, GalleryImagePayload, Project, ProjectPayload } from '../types';

const DB_NAME = 'HousePainterDB';
const PROJECTS_STORE = 'projects';
const IMAGES_STORE = 'generatedImages';
const DB_VERSION = 2; // Incremented version for schema change

let db: IDBDatabase | null = null;

export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('Error opening IndexedDB');
      reject('Error opening IndexedDB');
    };

    request.onsuccess = (event) => {
      db = (event.target as IDBOpenDBRequest).result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const dbInstance = (event.target as IDBOpenDBRequest).result;
      const transaction = (event.target as IDBOpenDBRequest).transaction;

      // Create projects store if it doesn't exist
      if (!dbInstance.objectStoreNames.contains(PROJECTS_STORE)) {
        dbInstance.createObjectStore(PROJECTS_STORE, { keyPath: 'id', autoIncrement: true });
      }

      // Handle images store migration/creation
      let imageStore: IDBObjectStore;
      if (dbInstance.objectStoreNames.contains(IMAGES_STORE)) {
        imageStore = transaction!.objectStore(IMAGES_STORE);
      } else {
        imageStore = dbInstance.createObjectStore(IMAGES_STORE, { keyPath: 'id', autoIncrement: true });
      }

      // Add projectId index if it doesn't exist
      if (!imageStore.indexNames.contains('projectId')) {
        imageStore.createIndex('projectId', 'projectId', { unique: false });
      }
    };
  });
};

const getTransaction = (stores: string[], mode: IDBTransactionMode): IDBTransaction => {
    if (!db) {
      throw new Error('Database not initialized. Call initDB first.');
    }
    return db.transaction(stores, mode);
};

// --- Project Functions ---

export const addProject = (project: ProjectPayload): Promise<number> => {
  return new Promise((resolve, reject) => {
    const tx = getTransaction([PROJECTS_STORE], 'readwrite');
    const store = tx.objectStore(PROJECTS_STORE);
    const request = store.add(project);
    request.onsuccess = () => resolve(request.result as number);
    request.onerror = () => reject(request.error);
  });
};

export const getProjects = (): Promise<Project[]> => {
    return new Promise((resolve, reject) => {
      const tx = getTransaction([PROJECTS_STORE, IMAGES_STORE], 'readonly');
      const projectStore = tx.objectStore(PROJECTS_STORE);
      const imageStore = tx.objectStore(IMAGES_STORE);
      const imageIndex = imageStore.index('projectId');

      const projectRequest = projectStore.getAll();
      projectRequest.onsuccess = () => {
        const projects = projectRequest.result as Project[];
        if (projects.length === 0) {
          resolve([]);
          return;
        }

        projects.forEach((proj) => {
          const imageRequest = imageIndex.getAll(proj.id);
          imageRequest.onsuccess = () => {
            const images = imageRequest.result as GalleryImage[];
            if (images && images.length > 0) {
              // Sort images descending by timestamp
              const sorted = [...images].sort((a, b) => b.timestamp - a.timestamp);
              proj.thumbnail = sorted[0].base64;
            } else {
              proj.thumbnail = proj.originalImage;
            }
          };
          imageRequest.onerror = () => {
            proj.thumbnail = proj.originalImage;
          };
        });

        tx.oncomplete = () => {
          resolve(projects.sort((a, b) => b.updatedAt - a.updatedAt));
        };
      };

      projectRequest.onerror = () => reject(projectRequest.error);
      tx.onerror = () => reject(tx.error);
    });
};

export const updateProject = (project: Project): Promise<void> => {
    return new Promise((resolve, reject) => {
      const store = getTransaction([PROJECTS_STORE], 'readwrite').objectStore(PROJECTS_STORE);
      const request = store.put(project);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
};

export const deleteProject = (id: number): Promise<void> => {
    return new Promise((resolve, reject) => {
        const tx = getTransaction([PROJECTS_STORE, IMAGES_STORE], 'readwrite');
        const projectStore = tx.objectStore(PROJECTS_STORE);
        const imageStore = tx.objectStore(IMAGES_STORE);
        const imageIndex = imageStore.index('projectId');

        // 1. Delete all images associated with the project
        const imageRequest = imageIndex.getAll(id);
        imageRequest.onsuccess = () => {
            const imagesToDelete = imageRequest.result as GalleryImage[];
            imagesToDelete.forEach(img => imageStore.delete(img.id));

            // 2. Delete the project itself
            const projectDeleteRequest = projectStore.delete(id);
            projectDeleteRequest.onerror = () => reject(projectDeleteRequest.error);
        };
        imageRequest.onerror = () => reject(imageRequest.error);

        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
};

export const getProjectWithImages = (id: number): Promise<{ project: Project; images: GalleryImage[] }> => {
  return new Promise((resolve, reject) => {
    const tx = getTransaction([PROJECTS_STORE, IMAGES_STORE], 'readonly');
    const projectStore = tx.objectStore(PROJECTS_STORE);
    const imageStore = tx.objectStore(IMAGES_STORE);
    const imageIndex = imageStore.index('projectId');

    let project: Project;
    let images: GalleryImage[];

    const projectRequest = projectStore.get(id);
    projectRequest.onsuccess = () => {
      project = projectRequest.result as Project;
    };
    projectRequest.onerror = () => reject(projectRequest.error);

    const imageRequest = imageIndex.getAll(id);
    imageRequest.onsuccess = () => {
      images = (imageRequest.result as GalleryImage[]).sort((a, b) => b.timestamp - a.timestamp);
    };
    imageRequest.onerror = () => reject(imageRequest.error);

    tx.oncomplete = () => {
      if (project) {
        resolve({ project, images });
      } else {
        reject(new Error(`Project with id ${id} not found.`));
      }
    };
    tx.onerror = () => reject(tx.error);
  });
};

export const importProject = (projectData: Project, imagesData: GalleryImage[]): Promise<number> => {
  return new Promise((resolve, reject) => {
    const tx = getTransaction([PROJECTS_STORE, IMAGES_STORE], 'readwrite');
    const projectStore = tx.objectStore(PROJECTS_STORE);
    const imageStore = tx.objectStore(IMAGES_STORE);

    // Prepare project payload, stripping old ID and updating timestamps
    const { id, ...restOfProject } = projectData;
    const projectPayload: ProjectPayload = {
      ...restOfProject,
      name: `${projectData.name} (Imported)`, // Avoid name collisions
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const addProjectRequest = projectStore.add(projectPayload);

    addProjectRequest.onsuccess = () => {
      const newProjectId = addProjectRequest.result as number;
      
      if (imagesData && imagesData.length > 0) {
        // Prepare and add each image
        imagesData.forEach(imageData => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { id: imageId, projectId: oldProjectId, ...restOfImage } = imageData;
          const imagePayload: GalleryImagePayload = {
            ...restOfImage,
            projectId: newProjectId, // Link to the NEW project ID
          };
          imageStore.add(imagePayload);
        });
      }
      
      // We need to wait for the transaction to complete to ensure all writes succeeded.
      // We store the new project ID to be returned on transaction completion.
      let finalProjectId: number;
      if (addProjectRequest.result) {
        finalProjectId = newProjectId;
        tx.oncomplete = () => resolve(finalProjectId);
      }
    };

    addProjectRequest.onerror = () => reject(addProjectRequest.error);
    tx.onerror = () => reject(tx.error);
  });
};


// --- Image Functions ---

export const addImage = (image: GalleryImagePayload): Promise<number> => {
  return new Promise((resolve, reject) => {
    const store = getTransaction([IMAGES_STORE], 'readwrite').objectStore(IMAGES_STORE);
    const request = store.add(image);
    request.onsuccess = () => resolve(request.result as number);
    request.onerror = () => reject(request.error);
  });
};

export const getImagesForProject = (projectId: number): Promise<GalleryImage[]> => {
  return new Promise((resolve, reject) => {
    const store = getTransaction([IMAGES_STORE], 'readonly').objectStore(IMAGES_STORE);
    const index = store.index('projectId');
    const request = index.getAll(projectId);
    request.onsuccess = () => resolve((request.result as GalleryImage[]).sort((a, b) => b.timestamp - a.timestamp)); // Most recent first
    request.onerror = () => reject(request.error);
  });
};

export const deleteImage = (id: number): Promise<void> => {
  return new Promise((resolve, reject) => {
    const store = getTransaction([IMAGES_STORE], 'readwrite').objectStore(IMAGES_STORE);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};