export const stories = [
  ["Kolam Bebek", "Gali kolam", "Ratakan dasar", "Isi air"],
  ["Jalan Baru", "Gali jalur", "Tuang pasir", "Ratakan pasir"],
  ["Jalan Rata", "Tuang kerikil", "Sebar kerikil", "Basahi jalan"],
  ["Kebun Gogo", "Gali kebun", "Tuang kompos", "Siram tanaman"],
  ["Menara Lampu", "Tuang batu", "Ratakan batu", "Pasang menara"],
  ["Rumah Kita", "Siapkan lahan", "Padatkan tanah", "Bangun rumah"],
  ["Tolong Kelinci", "Gali batu", "Buka jalan", "Isi kolam"],
  ["Jembatan Gajah", "Tuang batu", "Ratakan tepi", "Pasang jembatan"],
  ["Taman Dino", "Cari tulang", "Antar tulang", "Susun tulang"],
];
// Job numbers follow the vehicle selection order.
const jobs = [
  [0, 2, 3],
  [0, 1, 2],
  [1, 2, 3],
  [0, 1, 3],
  [1, 2, 4],
  null,
  [0, 2, 3],
  [1, 2, 4],
  [0, 1, 4],
];

export const finishLine = 22;
export const jobCount = (story) => jobs[story]?.length ?? finishLine - 15;

export function mission(story, part) {
  if (story === 5) {
    const done = part === jobCount(story);
    return {
      story,
      job: done ? 5 : Math.min(4, part),
      stars: done ? 3 : Math.min(2, Math.floor(part / 2)),
      part: Math.max(0, part - 4),
      pile: 3,
    };
  }
  const route = jobs[story];
  return {
    story,
    part,
    stars: part,
    job: route[part],
    completed: route.slice(0, part),
    pile: [null, 0, 1, null, 2, 3, null, 4, null][story],
  };
}

export function journey(step) {
  const story = Math.min(5, Math.floor(step / 3));
  return mission(story, step - story * 3);
}
