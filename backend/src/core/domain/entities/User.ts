import { Email } from '../value-objects/Email';
import { Phone } from '../value-objects/Phone';
import { Address } from '../value-objects/Address';
import { Money } from '../value-objects/Money';
import { Rating } from '../value-objects/Rating';

export interface UserProps {
  id?: number;
  email?: Email;
  phone?: Phone;
  password_hash: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  is_verified: boolean;
  country_code?: string;
  city_id?: number;
  date_of_birth?: Date;
  avatar?: string;
  created_at?: Date;
  updated_at?: Date;
  deleted_at?: Date;
}

export enum UserRole {
  CUSTOMER = 'customer',
  RESTAURANT_OWNER = 'restaurant_owner',
  DELIVERY_DRIVER = 'delivery_driver',
  MODERATOR = 'moderator',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin'
}

export class User {
  private constructor(private props: UserProps) {}

  static create(props: UserProps): User {
    return new User(props);
  }

  static fromPersistence(data: any): User {
    return new User({
      id: data.id,
      email: data.email ? Email.create(data.email) : undefined,
      phone: data.phone ? Phone.create(data.phone) : undefined,
      password_hash: data.password_hash,
      full_name: data.full_name,
      role: data.role as UserRole,
      is_active: data.is_active,
      is_verified: data.is_verified,
      country_code: data.country_code,
      city_id: data.city_id,
      date_of_birth: data.date_of_birth,
      avatar: data.avatar,
      created_at: data.created_at,
      updated_at: data.updated_at,
      deleted_at: data.deleted_at
    });
  }

  // Getters
  get id(): number | undefined {
    return this.props.id;
  }

  get email(): Email | undefined {
    return this.props.email;
  }

  get phone(): Phone | undefined {
    return this.props.phone;
  }

  get passwordHash(): string {
    return this.props.password_hash;
  }

  get fullName(): string {
    return this.props.full_name;
  }

  get role(): UserRole {
    return this.props.role;
  }

  get isActive(): boolean {
    return this.props.is_active;
  }

  get isVerified(): boolean {
    return this.props.is_verified;
  }

  get countryCode(): string | undefined {
    return this.props.country_code;
  }

  get cityId(): number | undefined {
    return this.props.city_id;
  }

  get dateOfBirth(): Date | undefined {
    return this.props.date_of_birth;
  }

  get avatar(): string | undefined {
    return this.props.avatar;
  }

  get createdAt(): Date | undefined {
    return this.props.created_at;
  }

  get updatedAt(): Date | undefined {
    return this.props.updated_at;
  }

  get deletedAt(): Date | undefined {
    return this.props.deleted_at;
  }

  // Business methods
  updateProfile(updates: Partial<Pick<UserProps, 'full_name' | 'avatar' | 'date_of_birth'>>): void {
    if (updates.full_name) {
      this.props.full_name = updates.full_name;
    }
    if (updates.avatar) {
      this.props.avatar = updates.avatar;
    }
    if (updates.date_of_birth) {
      this.props.date_of_birth = updates.date_of_birth;
    }
    this.props.updated_at = new Date();
  }

  changePassword(newPasswordHash: string): void {
    this.props.password_hash = newPasswordHash;
    this.props.updated_at = new Date();
  }

  activate(): void {
    this.props.is_active = true;
    this.props.updated_at = new Date();
  }

  deactivate(): void {
    this.props.is_active = false;
    this.props.updated_at = new Date();
  }

  verify(): void {
    this.props.is_verified = true;
    this.props.updated_at = new Date();
  }

  softDelete(): void {
    this.props.deleted_at = new Date();
    this.props.updated_at = new Date();
  }

  hasRole(role: UserRole): boolean {
    return this.props.role === role;
  }

  hasAnyRole(roles: UserRole[]): boolean {
    return roles.includes(this.props.role);
  }

  isAdmin(): boolean {
    return this.hasAnyRole([UserRole.ADMIN, UserRole.SUPER_ADMIN]);
  }

  isRestaurantOwner(): boolean {
    return this.props.role === UserRole.RESTAURANT_OWNER;
  }

  isCustomer(): boolean {
    return this.props.role === UserRole.CUSTOMER;
  }

  canAccessUserData(targetUserId: number): boolean {
    return this.isAdmin() || this.props.id === targetUserId;
  }

  canManageRestaurants(): boolean {
    return this.hasAnyRole([UserRole.RESTAURANT_OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN]);
  }

  canManageOrders(): boolean {
    return this.hasAnyRole([UserRole.RESTAURANT_OWNER, UserRole.DELIVERY_DRIVER, UserRole.ADMIN, UserRole.SUPER_ADMIN]);
  }

  // Validation methods
  isValid(): boolean {
    return !!(
      this.props.full_name &&
      this.props.password_hash &&
      (this.props.email || this.props.phone) &&
      this.props.role
    );
  }

  isDeleted(): boolean {
    return !!this.props.deleted_at;
  }

  // Convert to persistence format
  toPersistence(): any {
    return {
      id: this.props.id,
      email: this.props.email?.value,
      phone: this.props.phone?.value,
      password_hash: this.props.password_hash,
      full_name: this.props.full_name,
      role: this.props.role,
      is_active: this.props.is_active,
      is_verified: this.props.is_verified,
      country_code: this.props.country_code,
      city_id: this.props.city_id,
      date_of_birth: this.props.date_of_birth,
      avatar: this.props.avatar,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
      deleted_at: this.props.deleted_at
    };
  }

  // Convert to DTO format
  toDTO(): any {
    return {
      id: this.props.id,
      email: this.props.email?.value,
      phone: this.props.phone?.value,
      full_name: this.props.full_name,
      role: this.props.role,
      is_active: this.props.is_active,
      is_verified: this.props.is_verified,
      country_code: this.props.country_code,
      city_id: this.props.city_id,
      date_of_birth: this.props.date_of_birth,
      avatar: this.props.avatar,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at
    };
  }
}
