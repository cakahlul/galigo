export const stories = [
  ["Kolam Bebek", "Tepi kolam", "Tengah kolam", "Aliran air"],
  ["Jalan Baru", "Pasir", "Kerikil", "Batu"],
  ["Jalan Rata", "Awal jalan", "Tengah jalan", "Ujung jalan"],
  ["Kebun Gogo", "Bunga", "Wortel", "Apel"],
  ["Menara Lampu", "Dasar", "Menara", "Lampu"],
  ["Rumah Kita", "Siapkan lahan", "Padatkan tanah", "Bangun rumah"],
];
export const finishLine = 22;
export function journey(step) {
  const story = Math.min(5, Math.floor(step / 3));
  const job =
    step === finishLine ? 5 : step < 15 ? story : Math.min(4, step - 15);
  const stars =
    step < 15
      ? step % 3
      : step === finishLine
        ? 3
        : Math.min(2, Math.floor((step - 15) / 2));
  const part = step < 15 ? step % 3 : Math.max(0, step - 19);
  return { story, job, stars, part };
}
