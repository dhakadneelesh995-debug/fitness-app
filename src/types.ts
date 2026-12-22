export type UserRole = 'member' | 'admin';

export type FitnessGoal = 'Muscle Gain' | 'Fat Loss' | 'Strength' | 'Endurance' | 'Maintenance';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type MuscleGroup = 'Chest' | 'Back' | 'Shoulder' | 'Arms' | 'Legs' | 'Abs';

export type MealType = 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';

export type MembershipTierId = 'basic' | 'premium' | 'pro';

export type MemberStatus = 'active' | 'inactive';

export type AppRoute =
  | 'dashboard'
  | 'workouts'
  | 'diet'
  | 'progress'
  | 'membership'
  | 'profile'
  | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  role: UserRole;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  fitnessGoal: FitnessGoal;
  activityLevel: 'Sedentary' | 'Moderate' | 'Active' | 'Athlete';
  avatarUrl: string;
  status: MemberStatus;
  membershipTierId: MembershipTierId;
  membershipExpiry: string; // ISO date string
  joinedAt: string; // ISO date string
  dailyCalorieTarget: number;
  dailyWaterTargetMl: number;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  sets: number;
  reps: string;
  restSeconds: number;
  caloriesPerSet: number;
  tempo: string;
  videoCueType: 'press' | 'pull' | 'squat' | 'curl' | 'plank';
  instructions: string[];
  formTip: string;
  imageKey: 'chest' | 'back' | 'legs' | 'abs' | 'shoulder' | 'arms';
}

export interface WorkoutPlan {
  id: string;
  title: string;
  subtitle: string;
  level: DifficultyLevel;
  muscleGroups: MuscleGroup[];
  durationMin: number;
  caloriesEst: number;
  daysPerWeek: number;
  imageKey: 'hero' | 'chest' | 'back' | 'legs' | 'abs' | 'shoulder' | 'arms';
  exercises: Exercise[];
}

export interface WorkoutSessionLog {
  id: string;
  userId: string;
  planId: string;
  planTitle: string;
  muscleGroups: MuscleGroup[];
  completedAt: string; // ISO date string
  durationMin: number;
  caloriesBurned: number;
  setsCompleted: number;
  totalVolumeKg: number;
  exercisesCompleted: string[];
}

export interface MealItem {
  id: string;
  name: string;
  mealType: MealType;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  serving: string;
  goalTag?: FitnessGoal;
  date: string; // YYYY-MM-DD
  userId: string;
}

export interface FoodRecommendation {
  id: string;
  name: string;
  category: string;
  serving: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  benefits: string;
  bestFor: FitnessGoal[];
}

export interface WaterLog {
  userId: string;
  date: string; // YYYY-MM-DD
  amountMl: number;
}

export interface WeightEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  bodyFatPct?: number;
}

export interface BodyMeasurement {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  chestCm: number;
  waistCm: number;
  armsCm: number;
  thighsCm: number;
  shouldersCm: number;
}

export interface MembershipPlan {
  id: MembershipTierId;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  billingLabel: string;
  features: string[];
  highlighted?: boolean;
  maxBookingsPerWeek: string;
  coachingSessions: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  userName: string;
  planId: MembershipTierId;
  planName: string;
  amount: number;
  currency: string;
  date: string; // ISO date string
  method: string;
  status: 'Paid' | 'Pending' | 'Refunded';
  invoiceNo: string;
}

export interface WorkoutReminder {
  id: string;
  userId: string;
  title: string;
  time: string; // HH:MM
  days: string[]; // ['Mon', 'Wed', 'Fri']
  enabled: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  category: 'workout' | 'nutrition' | 'membership' | 'reminder' | 'system';
}

export interface FitZoneDatabase {
  users: UserProfile[];
  workoutPlans: WorkoutPlan[];
  workoutLogs: WorkoutSessionLog[];
  meals: MealItem[];
  waterLogs: WaterLog[];
  weightEntries: WeightEntry[];
  measurements: BodyMeasurement[];
  membershipPlans: MembershipPlan[];
  payments: PaymentRecord[];
  reminders: WorkoutReminder[];
  notifications: AppNotification[];
  currentUserId: string | null;
}
