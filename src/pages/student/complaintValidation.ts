/** Client-side validation for the student complaint form. */
// Limits mirror firestore.rules (title ≤ 120, room ≤ 40) and storage.rules (≤ 5 MB, jpeg/png/webp).
export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 2000;
export const ROOM_MAX = 40;
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type FieldErrors = Partial<Record<"roomNumber" | "departmentId" | "title" | "description" | "photo", string>>;

export function validateComplaint(input: {
  roomNumber: string; departmentId: string; title: string; description: string; photoFile: File | null;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.roomNumber.trim()) errors.roomNumber = "Enter the room or area number.";
  else if (input.roomNumber.trim().length > ROOM_MAX) errors.roomNumber = `Keep this under ${ROOM_MAX} characters.`;
  if (!input.departmentId) errors.departmentId = "Choose the type of issue.";
  if (!input.title.trim()) errors.title = "Give the issue a short title.";
  else if (input.title.trim().length < 4) errors.title = "Add a little more detail to the title.";
  if (!input.description.trim()) errors.description = "Describe what is wrong.";
  else if (input.description.trim().length < 10) errors.description = "A sentence or two helps the team fix it first time.";
  if (input.photoFile) {
    if (!PHOTO_TYPES.includes(input.photoFile.type)) errors.photo = "Use a JPG, PNG or WebP image.";
    else if (input.photoFile.size > PHOTO_MAX_BYTES) errors.photo = "The photo must be 5 MB or smaller.";
  }
  return errors;
}

