export const dashboardMetrics = [
  { label: "Active products", value: "120", delta: "+21%", up: true },
  { label: "Out of stock", value: "6", delta: "-10%", up: false },
  { label: "Expiring soon", value: "12", delta: "+21%", up: true },
  { label: "Damaged", value: "4", delta: "-10%", up: false },
  { label: "Returned", value: "4", delta: "+14%", up: true },
] as const;

export const openAlerts = [
  {
    product: "Gentle Exfoliating Scrub",
    status: "Expired · GES-2602 · 6 jars",
    time: "Today, 10:05",
    isNew: true,
    tone: "danger" as const,
  },
  {
    product: "Black Soap Facial Cleanser",
    status: "Low stock · 40 pcs",
    time: "Today, 10:05",
    isNew: true,
    tone: "warning" as const,
  },
  {
    product: "Black Soap Facial Cleanser",
    status: "Expiring soon · BSC-2605 · 18 pcs",
    time: "Yesterday, 16:22",
    isNew: true,
    tone: "danger" as const,
  },
  {
    product: "Hyaluronic Hydrating Toner",
    status: "Out of stock · 0 pcs",
    time: "Yesterday, 14:10",
    isNew: true,
    tone: "neutral" as const,
  },
  {
    product: "Turmeric Glow Face Mask",
    status: "Expiring soon · TGM-2604 · 15 jars",
    time: "25 Oct 2026, 12:15",
    isNew: true,
    tone: "danger" as const,
  },
];

export const negativeBalances = [
  {
    product: "Niacinamide 10% Serum",
    meta: "Since Today, 10:05 · Chiamaka Eze",
    qty: "−6 pcs",
  },
  {
    product: "Kojic Acid Brightening Soap",
    meta: "Since Today, 10:05 · Chiamaka Eze",
    qty: "−6 pcs",
  },
];

export const stockWithoutBatch = [
  { product: "Shea Butter Body Cream", qty: "12 jars" },
  { product: "Lavender Body Wash", qty: "36 pcs" },
];

export const recentChanges = [
  {
    initials: "CE",
    tone: "green" as const,
    actor: "Chiamaka Eze",
    action: "Stock removed · NS-8812",
    detail: "Niacinamide 10% Serum · 24 → -6",
    note: "“Dispatched to Lekki retail partner (order #4471)”",
    time: "Today, 10:05",
  },
  {
    initials: "TB",
    tone: "amber" as const,
    actor: "Tunde Bakare",
    action: "Stock produced · VCS-2610-B",
    detail: "Vitamin C Brightening Serum · 86 → 206",
    note: "“Production run 02 Oct, batch VCS-2610-B”",
    time: "Today, 09:30",
  },
  {
    initials: "IM",
    tone: "amber" as const,
    actor: "Ibrahim Musa",
    action: "Stock removed · BSC-2605",
    detail: "Black Soap Facial Cleanser · 64 → 40",
    note: "“Weekly dispatch to Ikeja store”",
    time: "Yesterday, 16:22",
  },
  {
    initials: "CE",
    tone: "green" as const,
    actor: "Chiamaka Eze",
    action: "Stock removed · unassigned",
    detail: "Airless Pump Bottle · 300 → 180",
    note: "“Issued to production for Retinol fill”",
    time: "27 Oct 2026, 10:30",
  },
];

export const expiryWatch = [
  {
    month: "Oct",
    day: "12",
    product: "Hyaluronic Hydrating Toner",
    detail: "HT-24-118 · 9 pcs · expired 17 days ago",
    badge: "Expired" as const,
    danger: true,
  },
  {
    month: "Oct",
    day: "20",
    product: "Gentle Exfoliating Scrub",
    detail: "GES-2602 · 6 jars · expired 9 days ago",
    badge: "Expired" as const,
    danger: true,
  },
  {
    month: "Nov",
    day: "20",
    product: "Black Soap Facial Cleanser",
    detail: "BSC-2605 · 18 pcs · in 22 days",
    badge: "Expiring" as const,
    danger: false,
  },
  {
    month: "Dec",
    day: "1",
    product: "Tea Tree Spot Treatment",
    detail: "TTS-552 · 33 pcs · in 33 days",
    badge: "Expiring" as const,
    danger: false,
  },
  {
    month: "Dec",
    day: "10",
    product: "Turmeric Glow Face Mask",
    detail: "TGM-2604 · 15 jars · in 42 days",
    badge: "Expiring" as const,
    danger: false,
  },
];

export type InventoryStatus =
  | "In stock"
  | "Low stock"
  | "Out of stock"
  | "Expired"
  | "Expiring"
  | "Unassigned";

export type InventoryRow = {
  id: string;
  name: string;
  variant: string;
  sku: string;
  type: string;
  category: string;
  available: string;
  unit: string;
  min: string;
  bar: "inStock" | "lowStock" | "outOfStock";
  statuses: InventoryStatus[];
  nextExpiry: string;
  updated: string;
};

export const inventoryRows: InventoryRow[] = [
  {
    id: "pk-bot-0016",
    name: "Airless Pump Bottle",
    variant: "50 ml",
    sku: "PK-BOT-0016",
    type: "Raw / packaging",
    category: "Packaging",
    available: "180",
    unit: "pcs",
    min: "300",
    bar: "lowStock",
    statuses: ["Low stock"],
    nextExpiry: "Not tracked",
    updated: "25 Oct 2026",
  },
  {
    id: "sc-moi-0009",
    name: "Aloe Soothing Gel",
    variant: "150 ml",
    sku: "SC-MOI-0009",
    type: "Bought-in",
    category: "Moisturisers",
    available: "0",
    unit: "pcs",
    min: "30",
    bar: "outOfStock",
    statuses: ["Out of stock"],
    nextExpiry: "—",
    updated: "18 Oct 2026",
  },
  {
    id: "pk-bot-0015",
    name: "Amber Glass Dropper Bottle",
    variant: "30 ml",
    sku: "PK-BOT-0015",
    type: "Raw / packaging",
    category: "Packaging",
    available: "1,240",
    unit: "pcs",
    min: "500",
    bar: "inStock",
    statuses: ["In stock"],
    nextExpiry: "Not tracked",
    updated: "24 Oct 2026",
  },
  {
    id: "sc-cln-0002",
    name: "Black Soap Facial Cleanser",
    variant: "150 ml",
    sku: "SC-CLN-0002",
    type: "Manufactured",
    category: "Cleansers",
    available: "40",
    unit: "pcs",
    min: "50",
    bar: "lowStock",
    statuses: ["Low stock", "Expiring"],
    nextExpiry: "20 Nov 2026",
    updated: "11 Oct 2026",
  },
  {
    id: "sc-bod-0020",
    name: "Gentle Exfoliating Scrub",
    variant: "200 g",
    sku: "SC-BOD-0020",
    type: "Manufactured",
    category: "Body care",
    available: "28",
    unit: "jars",
    min: "25",
    bar: "inStock",
    statuses: ["In stock", "Expired"],
    nextExpiry: "15 Apr 2027",
    updated: "11 Oct 2026",
  },
  {
    id: "sc-ton-0004",
    name: "Hyaluronic Hydrating Toner",
    variant: "200 ml",
    sku: "SC-TON-0004",
    type: "Bought-in",
    category: "Toners",
    available: "0",
    unit: "pcs",
    min: "25",
    bar: "outOfStock",
    statuses: ["Out of stock", "Expired"],
    nextExpiry: "—",
    updated: "13 Oct 2026",
  },
  {
    id: "sc-cln-0011",
    name: "Kojic Acid Brightening Soap",
    variant: "135 g",
    sku: "SC-CLN-0011",
    type: "Bought-in",
    category: "Cleansers",
    available: "234",
    unit: "bars",
    min: "60",
    bar: "inStock",
    statuses: ["In stock", "Unassigned"],
    nextExpiry: "1 Jul 2027",
    updated: "20 Oct 2026",
  },
  {
    id: "pk-box-0017",
    name: "Kraft Gift Box",
    variant: "Small",
    sku: "PK-BOX-0017",
    type: "Raw / packaging",
    category: "Packaging",
    available: "0",
    unit: "pcs",
    min: "200",
    bar: "outOfStock",
    statuses: ["Out of stock"],
    nextExpiry: "Not tracked",
    updated: "26 Oct 2026",
  },
  {
    id: "sc-bod-0022",
    name: "Lavender Body Wash",
    variant: "300 ml",
    sku: "SC-BOD-0022",
    type: "Bought-in",
    category: "Body care",
    available: "36",
    unit: "pcs",
    min: "30",
    bar: "inStock",
    statuses: ["In stock", "Unassigned"],
    nextExpiry: "—",
    updated: "13 Oct 2026",
  },
  {
    id: "sc-ser-0008",
    name: "Niacinamide 10% Serum",
    variant: "30 ml",
    sku: "SC-SER-0008",
    type: "Manufactured",
    category: "Serums",
    available: "−6",
    unit: "pcs",
    min: "40",
    bar: "outOfStock",
    statuses: ["Out of stock"],
    nextExpiry: "8 Mar 2027",
    updated: "29 Oct 2026",
  },
  {
    id: "sc-moi-0014",
    name: "Shea Butter Body Cream",
    variant: "250 ml",
    sku: "SC-MOI-0014",
    type: "Manufactured",
    category: "Moisturisers",
    available: "12",
    unit: "jars",
    min: "20",
    bar: "lowStock",
    statuses: ["Low stock", "Unassigned"],
    nextExpiry: "—",
    updated: "22 Oct 2026",
  },
  {
    id: "sc-ser-0025",
    name: "Vitamin C Brightening Serum",
    variant: "30 ml",
    sku: "SC-SER-0025",
    type: "Manufactured",
    category: "Serums",
    available: "206",
    unit: "pcs",
    min: "50",
    bar: "inStock",
    statuses: ["In stock"],
    nextExpiry: "2 Oct 2027",
    updated: "28 Oct 2026",
  },
];

export const productBatches = [
  {
    id: "BSC-2605",
    made: "Made 20 May 2026",
    source: "Produced in-house",
    expiry: "20 Nov 2026",
    expiryHint: "in 22 days",
    expiryUrgent: true,
    entered: "20 May 2026",
    qty: "18",
    unit: "pcs",
    state: "Expiring" as const,
  },
  {
    id: "BSC-2607",
    made: "Made 30 Jul 2026",
    source: "Produced in-house",
    expiry: "30 Jan 2027",
    expiryHint: "in 93 days",
    expiryUrgent: false,
    entered: "30 Jul 2026",
    qty: "22",
    unit: "pcs",
    state: "Good" as const,
  },
];

export const productDetail = {
  id: "pk-bot-0016",
  breadcrumb: ["Inventory", "Airless pump bottle"],
  statusBadge: "Low stock" as InventoryStatus,
  title: "Airless Pump Bottle",
  variant: "50 ml",
  subtitle: "PK-BOT-0016 · Packaging · Raw material or packaging",
  batchTracking: true,
  stats: [
    { label: "Quantity on hand", value: "180", unit: "pcs", hint: "Sum of all batches" },
    { label: "Available", value: "180", unit: "pcs", hint: "Excludes expired stock" },
    { label: "Expired", value: "0", unit: "pcs", hint: "Not counted as available" },
    { label: "Minimum level", value: "300", unit: "pcs", hint: "At or below minimum" },
  ],
  history: [
    {
      initials: "CE",
      line: "Chiamaka Eze · Stock removed · unassigned",
      time: "27 Oct 2026, 10:30",
      qtyChange: "Quantity on hand: 300 → 180",
      note: "“Issued to production for Retinol fill”",
    },
  ],
  alerts: [
    {
      title: "Low stock",
      detail: "40 pcs available, at or below the minimum of 50 pcs.",
      raised: "Raised Today, 10:05",
      isNew: true,
    },
  ],
  details: [
    ["SKU", "PK-BOT-0016"],
    ["Category", "Packaging"],
    ["Product type", "Raw material or packaging"],
    ["Size or variant", "50 ml"],
    ["Unit", "Pieces"],
    ["Minimum level", "300 pcs"],
    ["Batch tracking", "On"],
    ["Status", "Active"],
    ["Created", "18 Sep 2026"],
    ["Last updated", "25 Oct 2026"],
  ] as [string, string][],
};

export const updateStockTypes = [
  { id: "received", label: "Received", hint: "Stock delivered from a supplier" },
  { id: "produced", label: "Produced", hint: "Made in-house; creates a batch" },
  { id: "removed", label: "Outflow", hint: "Sold, used or sent out" },
  { id: "damaged", label: "Damaged", hint: "Broken, spoiled or unusable" },
  { id: "expired", label: "Expired", hint: "Written off past expiry" },
  { id: "corrected", label: "Corrected", hint: "Fix a count that was wrong" },
] as const;

export const updateReasonChips = [
  "Dispatched to retail partner",
  "Online orders",
  "Issued to production",
  "Samples for marketing",
] as const;

export const categories = [
  "Cleansers",
  "Moisturisers",
  "Serums",
  "Toners",
  "Body care",
  "Packaging",
];

export const units = [
  "Pieces (pcs)",
  "Jars",
  "Bars",
  "Bottles",
  "Boxes",
];

export type UserStatus = "Active" | "Invited" | "Deactivated";
export type RoleName = "Administrator" | "Inventory Manager" | "Inventory Staff" | "Read-only User";
export type AvatarTone = "amber" | "green" | "blue" | "grey";

export type UserRow = {
  id: string;
  initials: string;
  tone: AvatarTone;
  name: string;
  email: string;
  role: RoleName;
  status: UserStatus;
  lastActive: string;
  isYou?: boolean;
};

export const userRows: UserRow[] = [
  {
    id: "adaeze-okafor",
    initials: "AO",
    tone: "amber",
    name: "Adaeze Okafor",
    email: "adaeze.okafor@sinaicollaterals.com",
    role: "Administrator",
    status: "Active",
    lastActive: "Today, 12:22",
    isYou: true,
  },
  {
    id: "tunde-bakare",
    initials: "TB",
    tone: "amber",
    name: "Tunde Bakare",
    email: "tunde.bakare@sinaicollaterals.com",
    role: "Inventory Manager",
    status: "Active",
    lastActive: "Today, 08:47",
  },
  {
    id: "chiamaka-eze",
    initials: "CE",
    tone: "green",
    name: "Chiamaka Eze",
    email: "chiamaka.eze@sinaicollaterals.com",
    role: "Inventory Staff",
    status: "Active",
    lastActive: "Today, 10:05",
  },
  {
    id: "ibrahim-musa",
    initials: "IM",
    tone: "amber",
    name: "Ibrahim Musa",
    email: "ibrahim.musa@sinaicollaterals.com",
    role: "Inventory Staff",
    status: "Active",
    lastActive: "Yesterday, 16:30",
  },
  {
    id: "folake-adeyemi",
    initials: "FA",
    tone: "blue",
    name: "Folake Adeyemi",
    email: "folake.adeyemi@sinaicollaterals.com",
    role: "Read-only User",
    status: "Active",
    lastActive: "27 Oct 2026, 11:20",
  },
  {
    id: "emeka-nwosu",
    initials: "EN",
    tone: "grey",
    name: "Emeka Nwosu",
    email: "emeka.nwosu@sinaicollaterals.com",
    role: "Inventory Staff",
    status: "Deactivated",
    lastActive: "10 Oct 2026, 14:02",
  },
  {
    id: "kelechi-uche",
    initials: "KU",
    tone: "amber",
    name: "Kelechi Uche",
    email: "kelechi.uche@sinaicollaterals.com",
    role: "Inventory Manager",
    status: "Invited",
    lastActive: "Invited 27 Oct 2026",
  },
  {
    id: "blessing-okon",
    initials: "BO",
    tone: "blue",
    name: "Blessing Okon",
    email: "blessing.okon@sinaicollaterals.com",
    role: "Administrator",
    status: "Deactivated",
    lastActive: "30 Sep 2026, 12:00",
  },
];

export const userStatusFilters = ["All", "Active", "Invited", "Deactivated"] as const;

export const roleCards: {
  name: RoleName;
  description: string;
  members: { initials: string; tone: AvatarTone }[];
}[] = [
  {
    name: "Administrator",
    description: "Manages access, staff roles and system configuration",
    members: [{ initials: "AO", tone: "amber" }],
  },
  {
    name: "Inventory Manager",
    description: "Owns the product catalogue and stock accuracy",
    members: [
      { initials: "TB", tone: "amber" },
      { initials: "KU", tone: "amber" },
    ],
  },
  {
    name: "Inventory Staff",
    description: "Performs day-to-day stock operations",
    members: [
      { initials: "CE", tone: "green" },
      { initials: "IM", tone: "amber" },
    ],
  },
  {
    name: "Read-only User",
    description: "Views inventory and alerts without changing them",
    members: [{ initials: "FA", tone: "blue" }],
  },
];

export type Permission = "yes" | "no" | "view";

// Columns: Administrator, Inventory Manager, Inventory Staff, Read-only User
export const permissionMatrix: {
  action: string;
  access: [Permission, Permission, Permission, Permission];
}[] = [
  { action: "View inventory and overview", access: ["yes", "yes", "yes", "yes"] },
  { action: "Create or edit products", access: ["yes", "yes", "yes", "no"] },
  { action: "Archive a product", access: ["yes", "yes", "no", "no"] },
  { action: "Record stock movements", access: ["yes", "yes", "yes", "no"] },
  { action: "Set minimum stock levels", access: ["yes", "yes", "no", "no"] },
  { action: "View and acknowledge alerts", access: ["yes", "yes", "yes", "view"] },
  { action: "Resolve alerts", access: ["yes", "yes", "yes", "no"] },
  { action: "View change log", access: ["yes", "yes", "no", "no"] },
  { action: "Manage users and roles", access: ["yes", "no", "no", "no"] },
  { action: "Change system settings", access: ["yes", "no", "no", "no"] },
];

export const roleOptions: { name: RoleName; description: string }[] = roleCards.map(
  ({ name, description }) => ({ name, description }),
);

export const settingsTabs = [
  { id: "stock-expiry", label: "Stock & expiry" },
  { id: "alert-recipients", label: "Alert recipients" },
  { id: "categories", label: "Categories" },
  { id: "units", label: "Units of measurement" },
  { id: "partners", label: "Suppliers & stores" },
] as const;

export type SettingsTabId = (typeof settingsTabs)[number]["id"];

export const stockSettingsDefaults = {
  minimumStock: "50",
  expiryWindow: "60",
  excludeExpired: true,
};

export const expiryWindowOptions = [
  { value: "30", label: "30", unit: "days" },
  { value: "60", label: "60", unit: "days" },
  { value: "90", label: "90", unit: "days" },
  { value: "custom", label: "Custom", unit: "days" },
];

export const alertRoleOptions = [
  "Administrator",
  "Inventory Manager",
  "Inventory Staff",
  "Read-only User",
];

export type AlertTypeId =
  | "low-stock"
  | "out-of-stock"
  | "negative-balance"
  | "expiring-soon"
  | "expired";

export type AlertPerson = { name: string; initials: string };

export type AlertRecipientType = {
  id: AlertTypeId;
  title: string;
  description: string;
  roles: string[];
  people: AlertPerson[];
};

export const alertRecipientTypes: AlertRecipientType[] = [
  {
    id: "low-stock",
    title: "Low stock",
    description: "Available quantity reaches or falls below the minimum level",
    roles: ["Inventory Manager"],
    people: [],
  },
  {
    id: "out-of-stock",
    title: "Out of stock",
    description: "Available quantity reaches zero",
    roles: ["Administrator", "Inventory Manager"],
    people: [],
  },
  {
    id: "negative-balance",
    title: "Negative balance",
    description: "A product or batch balance falls below zero",
    roles: ["Administrator", "Inventory Manager"],
    people: [],
  },
  {
    id: "expiring-soon",
    title: "Expiring soon",
    description: "A batch with stock is inside the expiry window",
    roles: ["Inventory Manager"],
    people: [{ name: "Chiamaka Eze", initials: "CE" }],
  },
  {
    id: "expired",
    title: "Expired",
    description: "A batch passes its expiry date and still holds stock",
    roles: ["Administrator", "Inventory Manager"],
    people: [],
  },
];

export type AlertPersonOption = AlertPerson & { tone: AvatarTone };

export const alertPersonOptions: AlertPersonOption[] = [
  { name: "Adaeze Okafor", initials: "AO", tone: "amber" },
  { name: "Tunde Bakare", initials: "TB", tone: "amber" },
  { name: "Chiamaka Eze", initials: "CE", tone: "green" },
  { name: "Ibrahim Musa", initials: "IM", tone: "amber" },
  { name: "Folake Adeyemi", initials: "FA", tone: "blue" },
];

export type SettingsListItem = {
  id: string;
  name: string;
  productCount: number;
  abbreviation?: string;
};

export const settingsCategories: SettingsListItem[] = [
  { id: "cleansers", name: "Cleansers", productCount: 3 },
  { id: "toners", name: "Toners", productCount: 1 },
  { id: "serums", name: "Serums", productCount: 2 },
  { id: "treatments", name: "Treatments", productCount: 1 },
  { id: "moisturisers", name: "Moisturisers", productCount: 1 },
  { id: "face-oils", name: "Face oils", productCount: 1 },
  { id: "masks", name: "Masks", productCount: 2 },
  { id: "sun-care", name: "Sun care", productCount: 1 },
  { id: "body-care", name: "Body care", productCount: 4 },
  { id: "lip-care", name: "Lip care", productCount: 1 },
  { id: "raw-materials", name: "Raw materials", productCount: 3 },
  { id: "packaging", name: "Packaging", productCount: 3 },
];

export const settingsUnits: SettingsListItem[] = [
  { id: "pieces", name: "Pieces", abbreviation: "pcs", productCount: 16 },
  { id: "jars", name: "Jars", abbreviation: "jars", productCount: 4 },
  { id: "bars", name: "Bars", abbreviation: "bars", productCount: 1 },
  { id: "kilograms", name: "Kilograms", abbreviation: "kg", productCount: 1 },
  { id: "litres", name: "Litres", abbreviation: "L", productCount: 2 },
  { id: "grams", name: "Grams", abbreviation: "g", productCount: 0 },
];

export type AlertType =
  | "Negative balance"
  | "Out of stock"
  | "Low stock"
  | "Expired"
  | "Expiring soon";

export type AlertRow = {
  id: string;
  type: AlertType;
  product: string;
  sku: string;
  batch?: string;
  description: string;
  raised: string;
  qty: string;
  unit: string;
  negative?: boolean;
  acknowledged: boolean;
  acknowledgedBy?: string;
  extraLabel: string;
  extraValue: string;
};

export const alertTabs = [
  { id: "open", label: "Open", count: 14 },
  { id: "new", label: "New", count: 10 },
  { id: "acknowledged", label: "Acknowledged", count: 4 },
  { id: "resolved", label: "Resolved · history", count: 3 },
] as const;

export const alertFilters = [
  { type: null, label: "All", count: null },
  { type: "Negative balance", label: "Negative balance", count: 2 },
  { type: "Out of stock", label: "Out of stock", count: 3 },
  { type: "Low stock", label: "Low stock", count: 4 },
  { type: "Expired", label: "Expired", count: 2 },
  { type: "Expiring soon", label: "Expiring soon", count: 3 },
] as const;

export const alertRows: AlertRow[] = [
  {
    id: "al-1",
    type: "Expired",
    product: "Gentle Exfoliating Scrub",
    sku: "SC-BOD-0020",
    batch: "GES-2602",
    description: "Batch GES-2602 expired on 20 Oct 2026 and still holds 6 jars.",
    raised: "Today, 10:05",
    qty: "6",
    unit: "jars",
    acknowledged: false,
    extraLabel: "Expiry date",
    extraValue: "20 Oct 2026",
  },
  {
    id: "al-2",
    type: "Low stock",
    product: "Black Soap Facial Cleanser",
    sku: "SC-CLN-0002",
    description: "40 pcs available, at or below the minimum of 50 pcs.",
    raised: "Today, 10:05",
    qty: "40",
    unit: "pcs",
    acknowledged: false,
    extraLabel: "Minimum level",
    extraValue: "50 pcs",
  },
  {
    id: "al-3",
    type: "Expiring soon",
    product: "Black Soap Facial Cleanser",
    sku: "SC-CLN-0002",
    batch: "BSC-2605",
    description: "Batch BSC-2605 expires on 20 Nov 2026 (in 22 days). 18 pcs affected.",
    raised: "Yesterday, 16:22",
    qty: "18",
    unit: "pcs",
    acknowledged: false,
    extraLabel: "Expiry date",
    extraValue: "20 Nov 2026",
  },
  {
    id: "al-4",
    type: "Out of stock",
    product: "Hyaluronic Hydrating Toner",
    sku: "SC-TON-0004",
    description: "No available stock. Minimum level is 25 pcs.",
    raised: "Yesterday, 14:10",
    qty: "0",
    unit: "pcs",
    acknowledged: false,
    extraLabel: "Minimum level",
    extraValue: "25 pcs",
  },
  {
    id: "al-5",
    type: "Expiring soon",
    product: "Turmeric Glow Face Mask",
    sku: "SC-MSK-0018",
    batch: "TGM-2604",
    description: "Batch TGM-2604 expires on 10 Dec 2026 (in 42 days). 15 jars affected.",
    raised: "25 Oct 2026, 12:15",
    qty: "15",
    unit: "jars",
    acknowledged: false,
    extraLabel: "Expiry date",
    extraValue: "10 Dec 2026",
  },
  {
    id: "al-6",
    type: "Negative balance",
    product: "Niacinamide 10% Serum",
    sku: "SC-SER-0008",
    description: "Recorded balance is −6 pcs. A movement was likely recorded before its receipt.",
    raised: "24 Oct 2026, 08:00",
    qty: "−6",
    unit: "pcs",
    negative: true,
    acknowledged: false,
    extraLabel: "Minimum level",
    extraValue: "40 pcs",
  },
  {
    id: "al-7",
    type: "Out of stock",
    product: "Kraft Gift Box",
    sku: "PK-BOX-0017",
    description: "No available stock. Minimum level is 200 pcs.",
    raised: "1 Oct 2026, 08:00",
    qty: "0",
    unit: "pcs",
    acknowledged: true,
    acknowledgedBy: "Tunde Bakare",
    extraLabel: "Minimum level",
    extraValue: "200 pcs",
  },
];

export const alertRecipients = [
  { initials: "AO", name: "Adaeze Okafor", role: "Administrator" },
  { initials: "TB", name: "Tunde Bakare", role: "Inventory Manager" },
] as const;

export type ChangeLogCategory = "Alert" | "Stock" | "Account";

export type ChangeLogEntry = {
  id: string;
  when: string;
  user: { initials: string; name: string; tone: "amber" | "green" };
  category: ChangeLogCategory;
  action: string;
  subject: string;
  field: string;
  oldValue: string;
  newValue: string;
  reason: string;
  wrapReason?: boolean;
};

export const changeLogTabs = [
  { key: "All", label: "All", categories: null, count: 23 },
  { key: "Stock", label: "Stock", categories: ["Stock"] },
  { key: "Products", label: "Products", categories: [] },
  { key: "Batches", label: "Batches", categories: [] },
  { key: "Roles & accounts", label: "Roles & accounts", categories: ["Account"] },
  { key: "Alerts", label: "Alerts", categories: ["Alert"] },
  { key: "Settings", label: "Settings", categories: [] },
] as const;

export const changeLogEntries: ChangeLogEntry[] = [
  {
    id: "cl-1",
    when: "Today, 13:30",
    user: { initials: "AO", name: "Adaeze Okafor", tone: "amber" },
    category: "Alert",
    action: "Out of stock alert resolved",
    subject: "Kraft Gift Box",
    field: "Status",
    oldValue: "Acknowledged",
    newValue: "Resolved",
    reason: "",
  },
  {
    id: "cl-2",
    when: "Today, 10:05",
    user: { initials: "CE", name: "Chiamaka Eze", tone: "green" },
    category: "Stock",
    action: "Stock removed · NS-8812",
    subject: "Niacinamide 10% Serum",
    field: "Quantity on hand",
    oldValue: "24",
    newValue: "-6",
    reason: "Dispatched to Lekki retail partner (order #4471)",
    wrapReason: true,
  },
  {
    id: "cl-3",
    when: "Today, 09:30",
    user: { initials: "TB", name: "Tunde Bakare", tone: "amber" },
    category: "Stock",
    action: "Stock produced · VCS-2610-B",
    subject: "Vitamin C Brightening Serum",
    field: "Quantity on hand",
    oldValue: "86",
    newValue: "206",
    reason: "Production run 02 Oct, batch VCS-2610-B",
    wrapReason: true,
  },
  {
    id: "cl-4",
    when: "Yesterday, 16:22",
    user: { initials: "IM", name: "Ibrahim Musa", tone: "amber" },
    category: "Stock",
    action: "Stock removed · BSC-2605",
    subject: "Black Soap Facial Cleanser",
    field: "Quantity on hand",
    oldValue: "64",
    newValue: "40",
    reason: "Weekly dispatch to Ikeja store",
  },
  {
    id: "cl-5",
    when: "Yesterday, 14:10",
    user: { initials: "CE", name: "Chiamaka Eze", tone: "green" },
    category: "Stock",
    action: "Stock removed · AG-1190",
    subject: "Aloe Soothing Gel",
    field: "Quantity on hand",
    oldValue: "18",
    newValue: "0",
    reason: "Online orders batch, 28 Oct",
  },
  {
    id: "cl-6",
    when: "Yesterday, 11:48",
    user: { initials: "IM", name: "Ibrahim Musa", tone: "amber" },
    category: "Stock",
    action: "Stock damaged · GES-2602",
    subject: "Gentle Exfoliating Scrub",
    field: "Quantity on hand",
    oldValue: "38",
    newValue: "34",
    reason: "Jars cracked in storage, shelf B3",
  },
  {
    id: "cl-7",
    when: "27 Oct 2026, 13:05",
    user: { initials: "TB", name: "Tunde Bakare", tone: "amber" },
    category: "Stock",
    action: "Stock received · SPF-6702",
    subject: "Mineral Sunscreen SPF 50",
    field: "Quantity on hand",
    oldValue: "48",
    newValue: "108",
    reason: "Supplier delivery, invoice SUN-2210",
  },
  {
    id: "cl-8",
    when: "27 Oct 2026, 10:30",
    user: { initials: "CE", name: "Chiamaka Eze", tone: "green" },
    category: "Stock",
    action: "Stock removed · unassigned",
    subject: "Airless Pump Bottle",
    field: "Quantity on hand",
    oldValue: "300",
    newValue: "180",
    reason: "Issued to production for Retinol fill",
  },
  {
    id: "cl-9",
    when: "27 Oct 2026, 09:15",
    user: { initials: "AO", name: "Adaeze Okafor", tone: "amber" },
    category: "Account",
    action: "User invited",
    subject: "Kelechi Uche",
    field: "Role",
    oldValue: "",
    newValue: "Inventory Manager",
    reason: "",
  },
];
