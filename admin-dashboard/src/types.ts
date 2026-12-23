export interface ApiEnvelope<T> {
  success: boolean;
  code: string;
  message: string;
  data: T;
  fieldErrors?: Record<string, string>;
  timestamp?: string;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface UserProfile {
  userId: string;
  companyId: string | null;
  companyName: string | null;
  companyTimezone: string;
  employeeId: string | null;
  employeeCode: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  branchName: string | null;
  departmentName: string | null;
  faceEnrollmentStatus: string;
  platformAdmin: boolean;
  roles: string[];
  permissions: string[];
  enabledPages?: string[];
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  legalName?: string;
  industry?: string;
  email: string;
  phone?: string;
  website?: string;
  address?: string;
  timezone: string;
  currency: string;
  status: string;
  geofenceEnabled: boolean;
  allowGeofenceException: boolean;
  requireFaceLiveness: boolean;
  faceMatchThreshold: number;
  faceDetectionThreshold: number;
  biometricRetentionDays: number;
  enabledPages: string[];
  pfEnabled: boolean;
  esiEnabled: boolean;
  pfEmployeeRate: number;
  pfEmployerRate: number;
  esiEmployeeRate: number;
  esiEmployerRate: number;
  basicSalaryPct: number;
  activeEmployees: number;
  createdAt: string;
}

export interface Branch {
  id: string;
  companyId: string;
  name: string;
  code: string;
  address?: string;
  city?: string;
  state?: string;
  country: string;
  postalCode?: string;
  timezone?: string;
  latitude?: number;
  longitude?: number;
  headquarters: boolean;
  active: boolean;
}

export interface Department {
  id: string;
  companyId: string;
  branchId?: string;
  name: string;
  code: string;
  description?: string;
  managerEmployeeId?: string;
  active: boolean;
}

export interface Employee {
  id: string;
  companyId: string;
  userId: string;
  branchId?: string;
  branchName?: string;
  departmentId?: string;
  departmentName?: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  workEmail: string;
  phone?: string;
  designation?: string;
  employmentType: string;
  joiningDate: string;
  reportingManagerId?: string;
  status: string;
  faceEnrollmentStatus: string;
  faceEnrolledAt?: string;
  manualAttendanceAllowed: boolean;
  annualCtcInr: number;
  pfApplicable: boolean;
  esiApplicable: boolean;
  roleName: string;
  hasPhoto?: boolean;
  createdAt: string;
}

export interface PageCatalogItem {
  key: string;
  label: string;
  description: string;
}

export interface PayrollConfig {
  pfEnabled: boolean;
  esiEnabled: boolean;
  pfEmployeeRate: number;
  pfEmployerRate: number;
  esiEmployeeRate: number;
  esiEmployerRate: number;
  basicSalaryPct: number;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  payMonth: string;
  workingDays: number;
  presentDays: number;
  paidLeaveDays: number;
  annualCtcInr: number;
  monthlyCtcInr: number;
  basicPayInr: number;
  hraInr: number;
  specialAllowanceInr: number;
  grossEarningsInr: number;
  pfEmployeeInr: number;
  pfEmployerInr: number;
  esiEmployeeInr: number;
  esiEmployerInr: number;
  totalDeductionsInr: number;
  netTakeHomeInr: number;
  status: 'DRAFT' | 'PROCESSED' | 'PAID';
  updatedAt: string;
}

export interface PayrollMonthSummary {
  payMonth: string;
  config: PayrollConfig;
  employeeCount: number;
  totalMonthlyCtcInr: number;
  totalGrossEarningsInr: number;
  totalPfEmployeeInr: number;
  totalPfEmployerInr: number;
  totalEsiEmployeeInr: number;
  totalEsiEmployerInr: number;
  totalDeductionsInr: number;
  totalNetTakeHomeInr: number;
  records: PayrollRecord[];
}

export interface MediaCaptureItem {
  key: string;
  fileName: string;
  category: string;
  format: string;
  sizeBytes: number;
  capturedAt: string;
}

export interface CompanyMediaStats {
  mediaRootFolder: string;
  companyFolder: string;
  storageFormat: string;
  totalImages: number;
  totalBytes: number;
  employeeFolders: number;
}

export interface Shift {
  id: string;
  companyId: string;
  branchId?: string;
  name: string;
  shiftType: string;
  startTime: string;
  endTime: string;
  overnight: boolean;
  gracePeriodMinutes: number;
  halfDayThresholdMinutes: number;
  fullDayThresholdMinutes: number;
  breakDurationMinutes: number;
  overtimeEnabled: boolean;
  overtimeThresholdMinutes: number;
  weeklyOffDays: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  active: boolean;
}

export interface Geofence {
  id: string;
  companyId: string;
  branchId: string;
  branchName?: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  maxAccuracyMeters: number;
  strictEnforcement: boolean;
  allowExceptionRequest: boolean;
  active: boolean;
}

export interface AttendanceSummary {
  id: string;
  employeeId: string;
  employeeCode?: string;
  employeeName: string;
  branchName?: string;
  departmentName?: string;
  attendanceDate: string;
  status: string;
  currentPunchState: string;
  firstCheckInAt?: string;
  lastCheckOutAt?: string;
  totalWorkMinutes: number;
  totalBreakMinutes: number;
  lateMinutes: number;
  earlyDepartureMinutes: number;
  overtimeMinutes: number;
  manualCorrected: boolean;
  correctionReason?: string;
}

export interface AttendancePunch {
  id: string;
  employeeId: string;
  employeeName: string;
  punchType: string;
  serverTimestamp: string;
  clientCapturedAt?: string;
  offlineSync: boolean;
  offlineDelaySeconds?: number;
  verificationMethod: string;
  faceVerified: boolean;
  faceConfidence?: number;
  livenessPassed: boolean;
  latitude?: number;
  longitude?: number;
  gpsAccuracyMeters?: number;
  distanceFromGeofenceMeters?: number;
  geofencePassed: boolean;
  mockLocationDetected: boolean;
  suspiciousFlags?: Record<string, unknown>;
  approvalStatus: string;
  rejectionReason?: string;
}

export interface AttendanceException {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode?: string;
  attendanceId?: string;
  punchId?: string;
  exceptionType: string;
  requestedPunchType?: string;
  requestedTimestamp?: string;
  reason: string;
  evidenceMetadata?: Record<string, unknown>;
  status: string;
  reviewerRemarks?: string;
  createdAt: string;
}

export interface LeaveType {
  id: string;
  name: string;
  code: string;
  paid: boolean;
  annualAllowanceDays: number;
  requiresDocument: boolean;
  active: boolean;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeCode?: string;
  employeeName: string;
  departmentName?: string;
  leaveTypeId: string;
  leaveTypeName?: string;
  leaveTypeCode?: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  halfDay: boolean;
  reason: string;
  hasDocument: boolean;
  documentOriginalName?: string;
  status: string;
  reviewerRemarks?: string;
  createdAt: string;
}

export interface OverviewStats {
  totalEmployees: number;
  presentToday: number;
  absentToday: number;
  lateArrivalsToday: number;
  onLeaveToday: number;
  currentlyWorking: number;
  attendancePercentage: number;
  weeklyTrend: Array<{ date: string; present: number; late: number; absent: number; onLeave: number }>;
  departmentBreakdown: Array<{ departmentName: string; totalEmployees: number; presentCount: number; lateCount: number; attendanceRate: number }>;
  branchBreakdown: Array<{ branchName: string; totalEmployees: number; presentCount: number; lateCount: number; attendanceRate: number }>;
}

export interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  description: string;
  monthlyPriceInr: number | null;
  perActiveEmployeeInr: number | null;
  maxEmployees: number | null;
  features: string[];
  custom: boolean;
}

export interface SubscriptionInfo {
  id: string;
  companyId: string;
  plan: SubscriptionPlan;
  status: string;
  billingCycle: string;
  activeEmployeeCount: number;
  quotedAmountInr: number | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  provider: string;
  autoRenew: boolean;
  pendingOrderId?: string;
  razorpayKeyId?: string;
}

export interface PaymentRecord {
  id: string;
  invoiceNumber: string;
  amountInr: number;
  currency: string;
  status: string;
  provider: string;
  providerOrderId?: string;
  providerPaymentId?: string;
  failureReason?: string;
  paidAt?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  companyId?: string;
  actorUserId?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId?: string;
  reason?: string;
  createdAt: string;
}
