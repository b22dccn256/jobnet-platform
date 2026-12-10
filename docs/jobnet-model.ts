export type ObjectId = string;
export type JsonData = Record<string, unknown>;

export enum Role {
  candidate = 'candidate',
  employer = 'employer',
  admin = 'admin',
}

export enum Level {
  intern = 'intern',
  junior = 'junior',
  middle = 'middle',
  senior = 'senior',
}

export enum CvTemplate {
  modern = 'modern',
  classic = 'classic',
  minimal = 'minimal',
}

export enum WorkMode {
  onsite = 'onsite',
  remote = 'remote',
  hybrid = 'hybrid',
}

export enum JobStatus {
  pending = 'pending',
  approved = 'approved',
  rejected = 'rejected',
  closed = 'closed',
}

export enum ApplicationStatus {
  applied = 'applied',
  contacted = 'contacted',
  interview = 'interview',
  hired = 'hired',
  rejected = 'rejected',
}

export enum PaymentStatus {
  pending = 'pending',
  success = 'success',
  failed = 'failed',
}

export enum InsightType {
  salary_by_category = 'salary_by_category',
  hot_skills = 'hot_skills',
  demand_trend = 'demand_trend',
}

export class User {
  private id!: ObjectId;
  private email!: string;
  private password!: string;
  private role!: Role;
  private fullName!: string;
  private phone!: string;
  private avatar!: string;
  private coverImage!: string;
  private gender!: string;
  private dateOfBirth!: string;
  private nationality!: string;
  private address!: string;
  private website!: string;
  private isActive!: boolean;
  private isVerified!: boolean;
  private resetPasswordToken!: string;
  private resetPasswordExpires!: Date;
  private bio!: string;
  private skills!: string[];
  private desiredTitle!: string;
  private desiredLevel!: Level;
  private desiredSalaryMin!: number;
  private desiredLocation!: string;
  private cvUrl!: string;
  private cvTemplate!: CvTemplate;
  private isCvPublic!: boolean;
  private cvShareToken!: string;
}

export class Company {
  private id!: ObjectId;
  private user!: User;
  private name!: string;
  private logo!: string;
  private description!: string;
  private address!: string;
  private website!: string;
  private size!: string;
  private industry!: string;
}

export class Category {
  private id!: ObjectId;
  private name!: string;
  private slug!: string;
  private description!: string;
}

export class Job {
  private id!: ObjectId;
  private company!: Company;
  private category!: Category;
  private title!: string;
  private description!: string;
  private benefits!: string;
  private requirements!: string;
  private skills!: string[];
  private location!: string;
  private workMode!: WorkMode;
  private level!: Level;
  private education!: string;
  private salaryMin!: number;
  private salaryMax!: number;
  private deadline!: Date;
  private status!: JobStatus;
  private rejectReason!: string;
}

export class Application {
  private id!: ObjectId;
  private job!: Job;
  private user!: User;
  private cvUrl!: string;
  private coverLetter!: string;
  private status!: ApplicationStatus;
  private appliedAt!: Date;
}

export class JobLike {
  private id!: ObjectId;
  private job!: Job;
  private user!: User;
}

export class CompanyFollow {
  private id!: ObjectId;
  private company!: Company;
  private user!: User;
}

export class Education {
  private id!: ObjectId;
  private user!: User;
  private school!: string;
  private major!: string;
  private degree!: string;
  private startDate!: Date;
  private endDate!: Date;
  private description!: string;
}

export class WorkExperience {
  private id!: ObjectId;
  private user!: User;
  private position!: string;
  private company!: string;
  private startDate!: Date;
  private endDate!: Date;
  private description!: string;
}

export class Project {
  private id!: ObjectId;
  private user!: User;
  private name!: string;
  private description!: string;
  private technologies!: string[];
  private url!: string;
}

export class Course {
  private id!: ObjectId;
  private user!: User;
  private name!: string;
  private organization!: string;
  private date!: Date;
  private description!: string;
}

export class Language {
  private id!: ObjectId;
  private user!: User;
  private name!: string;
  private level!: string;
}

export class Health {
  private id!: ObjectId;
  private user!: User;
  private height!: number;
  private weight!: number;
  private note!: string;
}

export class OtherInfo {
  private id!: ObjectId;
  private user!: User;
  private content!: string;
  private religion!: string;
  private hometown!: string;
  private emergencyContact!: string;
}

export class PremiumPackage {
  private id!: ObjectId;
  private name!: string;
  private price!: number;
  private durationDays!: number;
  private postLimit!: number;
  private features!: string[];
}

export class RecruiterPremium {
  private id!: ObjectId;
  private company!: Company;
  private package!: PremiumPackage;
  private startAt!: Date;
  private endAt!: Date;
  private remainingPosts!: number;
  private paymentRef!: string;
  private paymentStatus!: PaymentStatus;
}

export class ScrapedJob {
  private id!: ObjectId;
  private source!: string;
  private sourceUrl!: string;
  private title!: string;
  private company!: string;
  private location!: string;
  private salaryMin!: number;
  private salaryMax!: number;
  private skills!: string[];
  private category!: string;
  private postedAt!: Date;
  private scrapedAt!: Date;
}

export class MarketInsight {
  private id!: ObjectId;
  private type!: InsightType;
  private period!: string;
  private data!: JsonData;
  private generatedAt!: Date;
}
