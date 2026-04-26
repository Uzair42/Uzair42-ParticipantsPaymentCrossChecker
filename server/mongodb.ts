import { MongoClient, Db, ObjectId } from "mongodb";
import { ENV } from "./_core/env";

let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;

export async function connectToDatabase(): Promise<{ client: MongoClient; db: Db }> {
  if (cachedClient && cachedDb) {
    return { client: cachedClient, db: cachedDb };
  }

  const mongoUri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  if (!mongoUri) {
    throw new Error("MONGODB_URI or DATABASE_URL environment variable is not set");
  }

  try {
    const client = new MongoClient(mongoUri);
    await client.connect();

    const db = client.db("event_payment_verification");

    // Create indexes for better query performance
    await createIndexes(db);

    cachedClient = client;
    cachedDb = db;

    console.log("[MongoDB] Connected successfully");
    return { client, db };
  } catch (error) {
    console.error("[MongoDB] Connection failed:", error);
    throw error;
  }
}

async function createIndexes(db: Db): Promise<void> {
  try {
    // Users collection indexes
    await db.collection("users").createIndex({ openId: 1 }, { unique: true });
    await db.collection("users").createIndex({ email: 1 }, { unique: true });
    await db.collection("users").createIndex({ role: 1 });

    // Participants collection indexes
    await db.collection("participants").createIndex({ userId: 1 }, { unique: true });
    await db.collection("participants").createIndex({ rollNumber: 1 });

    // PaymentSubmissions collection indexes
    await db.collection("paymentSubmissions").createIndex({ participantId: 1 });
    await db.collection("paymentSubmissions").createIndex({ status: 1 });
    await db.collection("paymentSubmissions").createIndex({ createdAt: -1 });
    await db.collection("paymentSubmissions").createIndex({ verifiedBy: 1 });

    // InvitationCards collection indexes
    await db.collection("invitationCards").createIndex({ participantId: 1 }, { unique: true });
    await db.collection("invitationCards").createIndex({ qrCodeData: 1 }, { unique: true });
    await db.collection("invitationCards").createIndex({ qrToken: 1 }, { unique: true, sparse: true });
    await db.collection("eventSettings").createIndex({ key: 1 }, { unique: true });

    // AdminMessages collection indexes
    await db.collection("adminMessages").createIndex({ participantId: 1, createdAt: -1 });
    await db.collection("adminMessages").createIndex({ isRead: 1 });

    // Visitors collection indexes
    await db.collection("visitors").createIndex({ sessionId: 1 }, { unique: true });
    await db.collection("visitors").createIndex({ createdAt: -1 });

    // Notices collection indexes
    await db.collection("notices").createIndex({ createdAt: -1 });
    await db.collection("notices").createIndex({ isActive: 1 });

    // Notices collection indexes
    await db.collection("notices").createIndex({ createdAt: -1 });
    await db.collection("notices").createIndex({ isActive: 1 });

    console.log("[MongoDB] Indexes created successfully");
  } catch (error) {
    console.error("[MongoDB] Index creation failed:", error);
    // Don't throw - indexes might already exist
  }
}

export async function getDb(): Promise<Db> {
  if (!cachedDb) {
    const { db } = await connectToDatabase();
    return db;
  }
  return cachedDb;
}

// Type definitions for collections

export interface User {
  _id?: ObjectId;
  openId: string;
  email: string;
  name: string;
  phone?: string;
  role: "admin" | "participant";
  hashedPassword?: string;
  loginMethod?: string;
  createdAt: Date;
  updatedAt: Date;
  lastSignedIn: Date;
}

export interface Visitor {
  _id?: ObjectId;
  sessionId: string;
  pageType: "landing" | "register" | "login" | "other";
  firstSeenAt: Date;
  lastSeenAt: Date;
  visitCount: number;
  // Raw browser/device data
  userAgent?: string;
  platform?: string;
  os?: string;
  browser?: string;
  browserVersion?: string;
  screenWidth?: number;
  screenHeight?: number;
  colorDepth?: number;
  pixelDepth?: number;
  devicePixelRatio?: number;
  languages?: string[];
  language?: string;
  cookiesEnabled?: boolean;
  doNotTrack?: string;
  maxTouchPoints?: number;
  hardwareCores?: number;
  memoryGB?: number;
  // Network
  network?: string;
  connectionType?: string;
  connectionEffectiveType?: string;
  connectionDownlink?: number;
  connectionRtt?: number;
  connectionSaveData?: boolean;
  // IP + Geo (resolved)
  ip?: string;
  city?: string;
  country?: string;
  countryCode?: string;
  regionName?: string;
  isp?: string;
  org?: string;
  postal?: string;
  timezone?: string;
  latitude?: number;
  longitude?: number;
  rawIpData?: string;
  // Page context
  referrer?: string;
  pageUrl?: string;
  pageEnteredAt?: Date;
}

export interface Participant {
  _id?: ObjectId;
  userId: ObjectId;
  name: string;
  email: string;
  phone: string;
  rollNumber: string;
  semester: "2" | "4" | "6" | "8" | "ADP";
  shift: "morning" | "evening";
  isBlocked?: boolean;
  deviceTracking?: {
    // Raw browser/device data
    userAgent?: string;
    platform?: string;
    os?: string;
    browser?: string;
    browserVersion?: string;
    screenWidth?: number;
    screenHeight?: number;
    colorDepth?: number;
    pixelDepth?: number;
    devicePixelRatio?: number;
    languages?: string[];
    language?: string;
    cookiesEnabled?: boolean;
    doNotTrack?: string;
    maxTouchPoints?: number;
    hardwareCores?: number;
    memoryGB?: number;
    // Network
    network?: string;
    connectionType?: string;
    connectionEffectiveType?: string;
    connectionDownlink?: number;
    connectionRtt?: number;
    connectionSaveData?: boolean;
    // IP + Geo (resolved)
    ip?: string;
    city?: string;
    country?: string;
    countryCode?: string;
    regionName?: string;
    isp?: string;
    org?: string;
    postal?: string;
    timezone?: string;
    latitude?: number;
    longitude?: number;
    locationAccuracy?: number;
    exactLocation?: { lat: number; lng: number; source: "gps" | "ip" | "timezone" };
    // Raw IP API response (JSON string)
    rawIpData?: string;
    // Page context
    referrer?: string;
    pageUrl?: string;
    pageEnteredAt?: Date;
    permissionsReason?: string;
    lastUpdated?: Date;
  };
  lastActiveAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentSubmission {
  _id?: ObjectId;
  participantId: ObjectId;
  screenshotUrl: string;
  screenshotCloudinaryKey: string;
  accountName: string;
  accountNumber: string;
  paymentMethod: "JazzCash" | "EasyPaisa" | "Allied Bank" | "Other" | "Cash";
  status: "pending" | "approved" | "rejected";
  adminNotes?: string;
  verifiedBy?: ObjectId;
  verifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvitationCard {
  _id?: ObjectId;
  participantId: ObjectId;
  paymentSubmissionId: ObjectId;
  qrToken?: string;
  qrCodeData: string;
  eventCode: string;
  eventTitle: string;
  eventSubtitle?: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  expiresAt: string;
  instructions?: string;
  contactInfo?: string;
  cardGeneratedAt: Date;
  downloadedAt?: Date;
  createdAt: Date;
}

export interface CardCustomization {
  template: "emerald" | "royal-blue" | "crimson" | "monochrome" | "purple";
  colors?: {
    backgroundGradient?: { color1: string; color2: string; color3: string; direction: number };
    overlayGradient?: { color1: string; color2: string; color3: string; opacity: number; direction: number };
    borderMain?: string;
    borderDecorative?: string;
    borderDivider?: string;
    textPrimary?: string;
    textSecondary?: string;
    textAccent?: string;
    textMuted?: string;
    qrCode?: { foreground: string; background: string; container: string; border: string };
  };
  layout?: {
    showCornerDecorations?: boolean;
    showAccentLines?: boolean;
    cornerSize?: "sm" | "md" | "lg";
    borderWidth?: 1 | 2 | 3;
    borderRadius?: "sm" | "md" | "lg" | "xl";
  };
  images?: {
    logoUrl?: string;
    backgroundImageUrl?: string;
  };
  participantThemeOptions?: string[];
  allowParticipantChoice?: boolean;
}

export interface EventSettings {
  _id?: ObjectId;
  key: string;
  eventCode: string;
  eventTitle: string;
  eventSubtitle?: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  expiresAt: string;
  instructions?: string;
  contactInfo?: string;
  mapLocation?: {
    lat: number;
    lng: number;
    zoom: number;
    venueName: string;
    startLat: number;
    startLng: number;
    startName: string;
  };
  customization?: CardCustomization;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageReply {
  _id?: ObjectId;
  text: string;
  sentAt: Date;
  from: "admin" | "participant";
  senderName?: string;
}

export interface AdminMessage {
  _id?: ObjectId;
  participantId: ObjectId;
  subject: string;
  message: string;
  isRead: boolean;
  readAt?: Date;
  replies?: MessageReply[];
  mentionedName?: string;
  mentionedRollNo?: string;
  createdAt: Date;
}

export interface Notice {
  _id?: ObjectId;
  title: string;
  content: string;
  type: "info" | "warning" | "alert" | "event";
  isActive: boolean;
  priority: number; // For sorting
  createdAt: Date;
  updatedAt: Date;
}

// Database helper functions

export async function upsertUser(user: Partial<Omit<User, "_id" | "createdAt" | "updatedAt">> & { openId: string }): Promise<User> {
  const db = await getDb();
  const now = new Date();

  // Determine user role logic
  let finalRole = user.role;
  if (!finalRole) {
    if (user.openId === ENV.ownerOpenId || user.email === ENV.ownerOpenId) {
      finalRole = "admin";
    } else {
      finalRole = "participant";
    }
  }

  const setOnInsert = {
    createdAt: now,
  };

  const updatePayload = {
    ...user,
    role: finalRole,
  };

  const result = await db.collection("users").findOneAndUpdate(
    { openId: user.openId },
    {
      $set: {
        ...updatePayload,
        updatedAt: now,
      },
      $setOnInsert: setOnInsert,
    },
    { upsert: true, returnDocument: "after" }
  );

  const doc = result?.value || result;
  if (!doc || !doc._id) {
    throw new Error("Failed to upsert user");
  }

  return doc as User;
}

export async function getUserByOpenId(openId: string): Promise<User | null> {
  const db = await getDb();
  return db.collection("users").findOne({ openId }) as Promise<User | null>;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const db = await getDb();
  return db.collection("users").findOne({ email }) as Promise<User | null>;
}

export async function getUserById(id: ObjectId): Promise<User | null> {
  const db = await getDb();
  return db.collection("users").findOne({ _id: id }) as Promise<User | null>;
}

export async function getParticipantByUserId(userId: ObjectId): Promise<Participant | null> {
  const db = await getDb();
  return db.collection("participants").findOne({ userId }) as Promise<Participant | null>;
}

export async function getParticipantById(id: ObjectId): Promise<Participant | null> {
  const db = await getDb();
  return db.collection("participants").findOne({ _id: id }) as Promise<Participant | null>;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getParticipantsByRollNumber(rollNumber: string): Promise<Participant[]> {
  const db = await getDb();
  const trimmedRollNumber = rollNumber.trim();

  if (!trimmedRollNumber) {
    return [];
  }

  return db
    .collection("participants")
    .find({
      rollNumber: {
        $regex: new RegExp(`^${escapeRegex(trimmedRollNumber)}$`, "i"),
      },
    })
    .toArray() as Promise<Participant[]>;
}

export async function getParticipantByEmailAndRollNumber(
  email: string,
  rollNumber: string
): Promise<Participant | null> {
  const db = await getDb();
  return db
    .collection("participants")
    .findOne({ email, rollNumber }) as Promise<Participant | null>;
}

export async function createParticipant(participant: Omit<Participant, "_id" | "createdAt" | "updatedAt">): Promise<Participant> {
  const db = await getDb();
  const now = new Date();

  const result = await db.collection("participants").insertOne({
    ...participant,
    isBlocked: false,
    createdAt: now,
    updatedAt: now,
  });

  return {
    _id: result.insertedId,
    ...participant,
    isBlocked: false,
    createdAt: now,
    updatedAt: now,
  };
}

export async function blockParticipant(participantId: ObjectId, isBlocked: boolean): Promise<Participant | null> {
  const db = await getDb();
  const now = new Date();

  const result = await db.collection("participants").findOneAndUpdate(
    { _id: participantId },
    {
      $set: {
        isBlocked,
        updatedAt: now,
      },
    },
    { returnDocument: "after" }
  );

  return (result?.value || result) as Participant | null;
}

export async function updateParticipant(participantId: ObjectId, updates: Partial<Omit<Participant, "_id" | "userId" | "createdAt" | "updatedAt">>): Promise<Participant | null> {
  const db = await getDb();
  const now = new Date();

  const result = await db.collection("participants").findOneAndUpdate(
    { _id: participantId },
    {
      $set: {
        ...updates,
        updatedAt: now,
      },
    },
    { returnDocument: "after" }
  );

  return (result?.value || result) as Participant | null;
}

export async function createPaymentSubmission(submission: Omit<PaymentSubmission, "_id" | "createdAt" | "updatedAt">): Promise<PaymentSubmission> {
  const db = await getDb();
  const now = new Date();

  const result = await db.collection("paymentSubmissions").insertOne({
    ...submission,
    createdAt: now,
    updatedAt: now,
  });

  if (!result.insertedId) {
    throw new Error("Failed to create payment submission");
  }

  return {
    _id: result.insertedId,
    ...submission,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getPaymentSubmissionById(id: ObjectId): Promise<PaymentSubmission | null> {
  const db = await getDb();
  return db.collection("paymentSubmissions").findOne({ _id: id }) as Promise<PaymentSubmission | null>;
}

export async function getPaymentSubmissionByParticipantId(participantId: ObjectId): Promise<PaymentSubmission | null> {
  const db = await getDb();
  return db
    .collection("paymentSubmissions")
    .findOne({ participantId }, { sort: { createdAt: -1 } }) as Promise<PaymentSubmission | null>;
}

export async function getAllPaymentSubmissions(limit: number = 50, skip: number = 0): Promise<PaymentSubmission[]> {
  const db = await getDb();
  return db
    .collection("paymentSubmissions")
    .find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .toArray() as Promise<PaymentSubmission[]>;
}

export async function getPaymentSubmissionsByStatus(status: "pending" | "approved" | "rejected"): Promise<PaymentSubmission[]> {
  const db = await getDb();
  return db
    .collection("paymentSubmissions")
    .find({ status })
    .sort({ createdAt: -1 })
    .toArray() as Promise<PaymentSubmission[]>;
}

export async function getLatestPaymentSubmissionsByParticipantIds(
  participantIds: ObjectId[]
): Promise<Map<string, PaymentSubmission>> {
  const db = await getDb();

  if (participantIds.length === 0) {
    return new Map();
  }

  const submissions = (await db
    .collection("paymentSubmissions")
    .find({ participantId: { $in: participantIds } })
    .sort({ createdAt: -1 })
    .toArray()) as PaymentSubmission[];

  const latestByParticipantId = new Map<string, PaymentSubmission>();

  for (const submission of submissions) {
    const key = submission.participantId.toString();
    if (!latestByParticipantId.has(key)) {
      latestByParticipantId.set(key, submission);
    }
  }

  return latestByParticipantId;
}

export async function updatePaymentSubmission(
  id: ObjectId,
  updates: Partial<Omit<PaymentSubmission, "_id" | "createdAt">>
): Promise<PaymentSubmission | null> {
  const db = await getDb();
  const result = await db.collection("paymentSubmissions").findOneAndUpdate(
    { _id: id },
    {
      $set: {
        ...updates,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  const doc = result?.value || result;
  return doc && doc._id ? (doc as PaymentSubmission) : null;
}

export async function createInvitationCard(card: Omit<InvitationCard, "_id" | "createdAt">): Promise<InvitationCard> {
  const db = await getDb();
  const now = new Date();

  const result = await db.collection("invitationCards").insertOne({
    ...card,
    createdAt: now,
  });

  if (!result.insertedId) {
    throw new Error("Failed to create invitation card");
  }

  return {
    _id: result.insertedId,
    ...card,
    createdAt: now,
  };
}

export async function getInvitationCardByParticipantId(participantId: ObjectId): Promise<InvitationCard | null> {
  const db = await getDb();
  return db.collection("invitationCards").findOne({ participantId }) as Promise<InvitationCard | null>;
}

export async function getInvitationCardByQrCodeData(qrCodeData: string): Promise<InvitationCard | null> {
  const db = await getDb();
  return db.collection("invitationCards").findOne({ qrCodeData }) as Promise<InvitationCard | null>;
}

export async function getInvitationCardByQrToken(qrToken: string): Promise<InvitationCard | null> {
  const db = await getDb();
  return db.collection("invitationCards").findOne({ qrToken }) as Promise<InvitationCard | null>;
}

export async function updateInvitationCard(
  id: ObjectId,
  updates: Partial<Omit<InvitationCard, "_id" | "createdAt" | "participantId" | "paymentSubmissionId">>
): Promise<InvitationCard | null> {
  const db = await getDb();
  const result = await db.collection("invitationCards").findOneAndUpdate(
    { _id: id },
    {
      $set: {
        ...updates,
      },
    },
    { returnDocument: "after" }
  );

  const doc = result?.value || result;
  return doc && doc._id ? (doc as InvitationCard) : null;
}

export async function getActiveEventSettings(): Promise<EventSettings | null> {
  const db = await getDb();
  return db.collection("eventSettings").findOne({ key: "active" }) as Promise<EventSettings | null>;
}

export async function upsertActiveEventSettings(
  settings: Omit<EventSettings, "_id" | "key" | "createdAt" | "updatedAt">
): Promise<EventSettings> {
  const db = await getDb();
  const now = new Date();

  const result = await db.collection("eventSettings").findOneAndUpdate(
    { key: "active" },
    {
      $set: {
        ...settings,
        updatedAt: now,
      },
      $setOnInsert: {
        key: "active",
        createdAt: now,
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  const doc = result?.value || result;
  if (!doc || !doc._id) {
    throw new Error("Failed to save event settings");
  }

  return doc as EventSettings;
}

export async function getAllAdmins(): Promise<User[]> {
  const db = await getDb();
  return db.collection("users").find({ role: "admin" }).toArray() as Promise<User[]>;
}

export async function promoteUserToAdmin(userId: ObjectId): Promise<User | null> {
  const db = await getDb();
  const result = await db.collection("users").findOneAndUpdate(
    { _id: userId },
    {
      $set: {
        role: "admin",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  const doc = result?.value || result;
  return doc && doc._id ? (doc as User) : null;
}

export async function getAllParticipants(limit: number = 100, skip: number = 0): Promise<Participant[]> {
  const db = await getDb();
  return db
    .collection("participants")
    .find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .toArray() as Promise<Participant[]>;
}

export async function deleteParticipant(participantId: ObjectId): Promise<boolean> {
  const db = await getDb();

  // Delete payment submissions related to this participant
  await db.collection("paymentSubmissions").deleteMany({ participantId });

  // Delete invitation cards related to this participant
  await db.collection("invitationCards").deleteMany({ participantId });

  // Delete the participant
  const result = await db.collection("participants").deleteOne({ _id: participantId });

  return result.deletedCount > 0;
}

export async function deletePaymentSubmission(paymentId: ObjectId): Promise<PaymentSubmission | null> {
  const db = await getDb();

  // Get payment first to access its data before deletion
  const payment = await getPaymentSubmissionById(paymentId);
  
  if (!payment) {
    return null;
  }

  // Delete invitation cards related to this payment
  await db.collection("invitationCards").deleteMany({ paymentSubmissionId: paymentId });

  // Delete the payment submission
  await db.collection("paymentSubmissions").deleteOne({ _id: paymentId });

  return payment;
}

// ─── Admin Messages ───

export async function createAdminMessage(
  msg: Omit<AdminMessage, "_id" | "createdAt" | "isRead">
): Promise<AdminMessage> {
  const db = await getDb();
  const now = new Date();

  const result = await db.collection("adminMessages").insertOne({
    ...msg,
    isRead: false,
    createdAt: now,
  });

  return {
    _id: result.insertedId,
    ...msg,
    isRead: false,
    createdAt: now,
  };
}

export async function getMessagesByParticipantId(
  participantId: ObjectId,
  limit: number = 20
): Promise<AdminMessage[]> {
  const db = await getDb();
  return db
    .collection("adminMessages")
    .find({ participantId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray() as Promise<AdminMessage[]>;
}

export async function markMessageAsRead(messageId: ObjectId): Promise<boolean> {
  const db = await getDb();
  const result = await db.collection("adminMessages").updateOne(
    { _id: messageId },
    { $set: { isRead: true } }
  );
  return result.modifiedCount > 0;
}

export async function markAllMessagesAsRead(participantId: ObjectId): Promise<number> {
  const db = await getDb();
  const result = await db.collection("adminMessages").updateMany(
    { participantId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return result.modifiedCount;
}

export async function markMessageReadWithTimestamp(messageId: ObjectId): Promise<boolean> {
  const db = await getDb();
  const result = await db.collection("adminMessages").updateOne(
    { _id: messageId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return result.modifiedCount > 0;
}

export async function addReplyToMessage(
  messageId: ObjectId,
  reply: Omit<MessageReply, "_id">
): Promise<boolean> {
  const db = await getDb();
  const replyDoc: MessageReply = {
    _id: new ObjectId(),
    ...reply,
  };
  const result = await db.collection("adminMessages").updateOne(
    { _id: messageId },
    { $push: { replies: replyDoc } as any }
  );
  return result.modifiedCount > 0;
}

export async function getAllAdminMessages(
  limit: number = 200
): Promise<AdminMessage[]> {
  const db = await getDb();
  return db
    .collection("adminMessages")
    .find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray() as Promise<AdminMessage[]>;
}

export async function getMessagesByParticipantIdAdmin(
  participantId: ObjectId
): Promise<AdminMessage[]> {
  const db = await getDb();
  return db
    .collection("adminMessages")
    .find({ participantId })
    .sort({ createdAt: -1 })
    .toArray() as Promise<AdminMessage[]>;
}

// ─── Visitor Tracking ───

export async function upsertVisitor(
  sessionId: string,
  data: Omit<Visitor, "_id" | "sessionId" | "firstSeenAt" | "lastSeenAt" | "visitCount">
): Promise<void> {
  const db = await getDb();
  const now = new Date();
  await db.collection("visitors").updateOne(
    { sessionId },
    {
      $set: { ...data, lastSeenAt: now },
      $setOnInsert: { sessionId, firstSeenAt: now },
      $inc: { visitCount: 1 },
    },
    { upsert: true }
  );
}

export async function getAllVisitors(limit: number = 200): Promise<Visitor[]> {
  const db = await getDb();
  return db
    .collection("visitors")
    .find({})
    .sort({ lastSeenAt: -1 })
    .limit(limit)
    .toArray() as Promise<Visitor[]>;
}

// ─── Notices Board ───

export async function createNotice(
  notice: Omit<Notice, "_id" | "createdAt" | "updatedAt">
): Promise<Notice> {
  const db = await getDb();
  const now = new Date();
  const result = await db.collection("notices").insertOne({
    ...notice,
    createdAt: now,
    updatedAt: now,
  });
  return {
    _id: result.insertedId,
    ...notice,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getAllNotices(all: boolean = false): Promise<Notice[]> {
  const db = await getDb();
  const query = all ? {} : { isActive: true };
  return db
    .collection("notices")
    .find(query)
    .sort({ priority: -1, createdAt: -1 })
    .toArray() as Promise<Notice[]>;
}

export async function deleteNotice(id: ObjectId): Promise<boolean> {
  const db = await getDb();
  const result = await db.collection("notices").deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function updateNotice(
  id: ObjectId,
  updates: Partial<Omit<Notice, "_id" | "createdAt">>
): Promise<Notice | null> {
  const db = await getDb();
  const result = await db.collection("notices").findOneAndUpdate(
    { _id: id },
    {
      $set: {
        ...updates,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  const doc = result?.value || result;
  return doc && doc._id ? (doc as Notice) : null;
}
