import fs from 'fs';
import path from 'path';
import { createInitialDatabase } from './data.js';

const STORAGE_FILE = path.resolve(process.cwd(), 'server', 'db_storage.json');

export function loadDatabase(): ReturnType<typeof createInitialDatabase> {
  try {
    if (fs.existsSync(STORAGE_FILE)) {
      const raw = fs.readFileSync(STORAGE_FILE, 'utf-8');
      const data = JSON.parse(raw);
      if (data && data.schools && Array.isArray(data.schools) && data.delegations && data.gates) {
        const DEMO_SCHOOL_ID = 'school-fursan-ahsa';
        const BACKFILL_STUDENT_IDS = [
          'stu-010', 'stu-011', 'stu-012', 'stu-013', 'stu-014',
          'stu-015', 'stu-016', 'stu-017', 'stu-018', 'stu-019',
        ];
        if (
          data.schools.some((sc: any) => sc.id === DEMO_SCHOOL_ID) &&
          Array.isArray(data.students) &&
          Array.isArray(data.links)
        ) {
          const existingStudentIds = new Set(data.students.map((s: any) => s.id));
          const missingIds = BACKFILL_STUDENT_IDS.filter(id => !existingStudentIds.has(id));
          if (missingIds.length > 0) {
            const freshSeed = createInitialDatabase();
            const missingSet = new Set(missingIds);
            const studentsToAdd = freshSeed.students.filter(
              s => s.schoolId === DEMO_SCHOOL_ID && missingSet.has(s.id)
            );
            const linksToAdd = freshSeed.links.filter(
              l =>
                missingSet.has(l.studentId) &&
                !data.links.some(
                  (existing: any) =>
                    existing.id === l.id ||
                    (existing.guardianId === l.guardianId && existing.studentId === l.studentId)
                )
            );
            if (studentsToAdd.length > 0 || linksToAdd.length > 0) {
              data.students.push(...studentsToAdd);
              data.links.push(...linksToAdd);
              saveDatabase(data);
              console.log(`[Storage] Backfilled ${studentsToAdd.length} missing demo student(s) and ${linksToAdd.length} guardian link(s) for ${DEMO_SCHOOL_ID}.`);
            }
          }
        }
        console.log(`[Storage] Loaded persistent database with ${data.schools.length} schools, ${data.users.length} users, and ${data.pickupRequests?.length || 0} pickup requests.`);
        return data;
      } else {
        console.log('[Storage] Existing storage is legacy schema. Upgrading to new multi-tenant SaaS schema...');
      }
    }
  } catch (err) {
    console.error('[Storage] Error loading persistent database, creating fresh one:', err);
  }

  // Fallback to fresh initial database
  const initial = createInitialDatabase();
  saveDatabase(initial);
  return initial;
}

export function saveDatabase(db: any) {
  try {
    const dir = path.dirname(STORAGE_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    // Write atomically
    const tempFile = `${STORAGE_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tempFile, STORAGE_FILE);
  } catch (err) {
    console.error('[Storage] Error saving persistent database:', err);
  }
}
