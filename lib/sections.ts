// Shared between server pages, API routes and client forms. Plain data only.
export type FieldType = "text" | "textarea" | "number" | "date" | "time" | "checkbox" | "select" | "file";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  min?: number;
  max?: number;
};

export type Section = {
  table: string;
  title: string;
  orderBy: string;
  ascending: boolean;
  fileBased: boolean;
  authorColumn?: "author_id" | "uploaded_by";
  fields: Field[];
};

export const SECTIONS: Record<string, Section> = {
  notices: {
    table: "notices",
    title: "Notices & Announcements",
    orderBy: "created_at",
    ascending: false,
    fileBased: false,
    authorColumn: "author_id",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "body", label: "Details", type: "textarea" },
      { name: "important", label: "Mark as important", type: "checkbox" },
    ],
  },
  activities: {
    table: "activities",
    title: "Academic Activities",
    orderBy: "event_date",
    ascending: false,
    fileBased: false,
    authorColumn: "author_id",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      {
        name: "kind",
        label: "Type",
        type: "select",
        options: ["Event", "Competition", "Workshop", "Academic update"],
      },
      { name: "event_date", label: "Date", type: "date" },
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
  timetable: {
    table: "timetable_entries",
    title: "Weekly Timetable",
    orderBy: "day_of_week",
    ascending: true,
    fileBased: false,
    fields: [
      { name: "day_of_week", label: "Day (1 = Mon … 6 = Sat)", type: "number", required: true, min: 1, max: 6 },
      { name: "start_time", label: "Start time", type: "time", required: true },
      { name: "end_time", label: "End time", type: "time", required: true },
      { name: "subject", label: "Subject", type: "text", required: true },
      { name: "kind", label: "Session type", type: "select", options: ["lecture", "practical"] },
      { name: "room", label: "Room", type: "text" },
    ],
  },
  materials: {
    table: "materials",
    title: "Study Materials",
    orderBy: "created_at",
    ascending: false,
    fileBased: true,
    authorColumn: "uploaded_by",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "subject", label: "Subject", type: "text" },
      { name: "unit", label: "Unit", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "file", label: "File (PDF, PPT, DOCX, ZIP, TXT)", type: "file" },
    ],
  },
  diagrams: {
    table: "diagrams",
    title: "Diagrams",
    orderBy: "created_at",
    ascending: false,
    fileBased: true,
    authorColumn: "uploaded_by",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "subject", label: "Subject", type: "text" },
      { name: "unit", label: "Unit", type: "text" },
      { name: "file", label: "Image or PDF", type: "file" },
    ],
  },
};
