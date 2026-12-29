export const stories = [
  ["Kolam Bebek", "Gali kolam", "Ratakan dasar", "Isi air"],
  ["Jalan Baru", "Gali jalur", "Tuang pasir", "Ratakan pasir"],
  ["Jalan Rata", "Tuang kerikil", "Sebar kerikil", "Basahi jalan"],
  ["Kebun Gogo", "Gali kebun", "Tuang kompos", "Siram tanaman"],
  ["Menara Lampu", "Tuang batu", "Ratakan batu", "Pasang menara"],
  ["Rumah Kita", "Siapkan lahan", "Padatkan tanah", "Bangun rumah"],
];
// Job numbers follow the vehicle selection order.
const jobs = [
  [0, 2, 3],
  [0, 1, 2],
  [1, 2, 3],
  [0, 1, 3],
  [1, 2, 4],
];
export const finishLine = 22;
export function journey(step) {
  const story = Math.min(5, Math.floor(step / 3));
  const job =
    step === finishLine
      ? 5
      : step < 15
        ? jobs[story][step % 3]
        : Math.min(4, step - 15);
  const stars =
    step < 15
      ? step % 3
      : step === finishLine
        ? 3
        : Math.min(2, Math.floor((step - 15) / 2));
  const part = step < 15 ? step % 3 : Math.max(0, step - 19);
  const completed = jobs[story]?.slice(0, stars);
  const pile = [null, 0, 1, null, 2, 3][story];
  return { story, job, stars, part, completed, pile };
}
