import type { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/db';
import { logger } from '../src/lib/logger';
import { BCRYPT_ROUNDS } from '../src/services/users';

/** Safe to run on every deploy: it adds what is missing and never overwrites live data. */
async function ensureUser(username: string, password: string, name: string, role: Role): Promise<void> {
  if (await prisma.user.findUnique({ where: { username } })) return;
  await prisma.user.create({ data: { username, name, role, passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS) } });
}

// [title, category, venue, days from now, start hour (UTC), hours, capacity, description]
type Sample = [string, string, string, number, number, number, number, string];
const samples: Sample[] = [
  ['Intro to Machine Learning Workshop', 'Workshop', 'CS Lab 4, Academic Block 2', 6, 5, 3, 40, 'Hands-on session covering regression, classification and model evaluation in Python. Bring a laptop with Jupyter installed.'],
  ['Final Year Project Showcase', 'Exhibition', 'Main Auditorium', 9, 4, 6, 200, 'Graduating teams demonstrate their projects to faculty, industry guests and fellow students. Voting for the best project closes an hour before the end.'],
  ['One-to-One CV Clinic', 'Careers', 'Career Services, Room 12', 11, 6, 2, 3, 'Short individual reviews with a recruiter. Places are deliberately limited, so reserve only if you can attend.'],
  ['Open Mic and Poetry Evening', 'Culture', 'Student Centre Lawn', 13, 13, 3, 120, 'Poetry, music and spoken word from the literary society. Performers sign up at the desk on arrival.'],
  ['Inter-Department Football Final', 'Sports', 'University Sports Ground', 16, 10, 2, 350, 'The last two departments standing play for the autumn trophy. Seats are in the covered stand.'],
  ['Cloud Deployment Bootcamp', 'Workshop', 'CS Lab 2, Academic Block 1', 18, 5, 5, 30, 'Take a small web service from a repository to a monitored production deployment in one sitting.'],
  ['Research Methods Seminar', 'Seminar', 'Seminar Hall B', 20, 7, 2, 60, 'How to frame a question, survey the literature and choose a method you can defend. Aimed at thesis students.'],
  ['Women in Computing Panel', 'Panel', 'Main Auditorium', 23, 9, 2, 180, 'Engineers and researchers talk about their routes into the field, followed by open questions.'],
  ['Startup Pitch Night', 'Careers', 'Innovation Hub', 26, 12, 3, 80, 'Eight student teams, five minutes each, and a panel that asks difficult questions.'],
  ['Cyber Security Capture the Flag', 'Competition', 'CS Lab 1, Academic Block 1', 30, 4, 8, 48, 'Beginner-friendly challenges in web, crypto and forensics. Come alone or as a team of up to four.'],
  ['Photography Walk', 'Culture', 'Main Gate', 34, 2, 3, 25, 'A guided morning walk on composition and natural light. Phone cameras are welcome.'],
  ['Technical Writing Masterclass', 'Workshop', 'Library Conference Room', 38, 6, 3, 35, 'Turn messy notes into reports people finish reading. Includes a live edit of volunteers’ work.'],
];

async function seedEvents(): Promise<void> {
  if ((await prisma.event.count()) > 0) return;
  const at = (days: number, hour: number) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    date.setUTCHours(hour, 0, 0, 0);
    return date;
  };
  await prisma.event.createMany({
    data: samples.map(([title, category, venue, days, hour, hours, capacity, description]) => ({
      title,
      category,
      venue,
      description,
      capacity,
      seatsAvailable: capacity,
      startsAt: at(days, hour),
      endsAt: at(days, hour + hours),
    })),
  });
}

async function main(): Promise<void> {
  // Published in the exam paper, so these are demo accounts by design.
  await ensureUser('student1', 'pass1234', 'Student One', 'STUDENT');
  await ensureUser('student2', 'pass1234', 'Student Two', 'STUDENT');
  await ensureUser('staff1', 'pass1234', 'Staff One', 'STAFF');
  const { ADMIN_USERNAME, ADMIN_PASSWORD } = process.env;
  if (ADMIN_USERNAME && ADMIN_PASSWORD) await ensureUser(ADMIN_USERNAME, ADMIN_PASSWORD, 'Administrator', 'ADMIN');
  else logger.warn('ADMIN_PASSWORD is not set, so no admin account was created');
  await seedEvents();
  logger.info('seed complete');
}

main()
  .catch((err: unknown) => {
    logger.fatal({ err }, 'seed failed');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
