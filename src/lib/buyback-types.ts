export type FormState = {
  // Contact
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  street_address: string;
  city: string;
  state: string;
  zip_code: string;
  payout_method: "virtual_gift_card" | "physical_check" | "";

  // Device
  device_type: string;
  brand: string;
  model: string;
  storage_size: string;
  carrier_status: string;
  condition: string;
  powers_on: string;
  screen_cracked: string;
  body_damage: string;
  repaired_before: string;

  // Certifications
  cert_not_stolen: boolean;
  cert_lawful_owner: boolean;
  cert_locks_removed: boolean;
  cert_data_wiped: boolean;
  cert_estimate_subject_to_inspection: boolean;
  cert_rejection_or_revision: boolean;

  // ID
  id_type: string;
  id_issuer: string;
  id_name: string;
  imei_photo_unavailable: boolean;

  // Files
  id_front: File | null;
  id_back: File | null;
  front_device_photo: File | null;
  back_device_photo: File | null;
  powered_on_photo: File | null;
  imei_photo: File | null;
  screen_damage_photo: File | null;
  body_damage_photo: File | null;
  camera_lens_photo: File | null;
  accessories_photo: File | null;
  box_photo: File | null;
};

export const initialFormState: FormState = {
  first_name: "",
  last_name: "",
  phone: "",
  email: "",
  street_address: "",
  city: "",
  state: "",
  zip_code: "",
  payout_method: "",
  device_type: "",
  brand: "",
  model: "",
  storage_size: "",
  carrier_status: "",
  condition: "",
  powers_on: "",
  screen_cracked: "",
  body_damage: "",
  repaired_before: "",
  cert_not_stolen: false,
  cert_lawful_owner: false,
  cert_locks_removed: false,
  cert_data_wiped: false,
  cert_estimate_subject_to_inspection: false,
  cert_rejection_or_revision: false,
  id_type: "",
  id_issuer: "",
  id_name: "",
  imei_photo_unavailable: false,
  id_front: null,
  id_back: null,
  front_device_photo: null,
  back_device_photo: null,
  powered_on_photo: null,
  imei_photo: null,
  screen_damage_photo: null,
  body_damage_photo: null,
  camera_lens_photo: null,
  accessories_photo: null,
  box_photo: null,
};

export const FILE_FIELDS: (keyof FormState)[] = [
  "id_front",
  "id_back",
  "front_device_photo",
  "back_device_photo",
  "powered_on_photo",
  "imei_photo",
  "screen_damage_photo",
  "body_damage_photo",
  "camera_lens_photo",
  "accessories_photo",
  "box_photo",
];
