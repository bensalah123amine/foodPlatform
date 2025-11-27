export class Email {
  private readonly value: string;

  private constructor(email: string) {
    this.value = email.toLowerCase().trim();
  }

  static create(email: string): Email {
    if (!this.isValid(email)) {
      throw new Error('Invalid email format');
    }
    return new Email(email);
  }

  static isValid(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  getValue(): string {
    return this.value;
  }

  equals(other: Email): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

export class Phone {
  private readonly value: string;

  private constructor(phone: string) {
    this.value = phone.replace(/\D/g, ''); // Remove all non-digits
  }

  static create(phone: string): Phone {
    if (!this.isValid(phone)) {
      throw new Error('Invalid phone number format');
    }
    return new Phone(phone);
  }

  static isValid(phone: string): boolean {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length >= 10 && cleaned.length <= 15;
  }

  getValue(): string {
    return this.value;
  }

  getFormatted(): string {
    if (this.value.length === 10) {
      return `(${this.value.slice(0, 3)}) ${this.value.slice(3, 6)}-${this.value.slice(6)}`;
    }
    return this.value;
  }

  equals(other: Phone): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

export class Money {
  private readonly amount: number;
  private readonly currency: string;

  private constructor(amount: number, currency: string = 'USD') {
    if (amount < 0) {
      throw new Error('Money amount cannot be negative');
    }
    this.amount = Math.round(amount * 100) / 100; // Round to 2 decimal places
    this.currency = currency.toUpperCase();
  }

  static create(amount: number, currency: string = 'USD'): Money {
    return new Money(amount, currency);
  }

  static zero(currency: string = 'USD'): Money {
    return new Money(0, currency);
  }

  getAmount(): number {
    return this.amount;
  }

  getCurrency(): string {
    return this.currency;
  }

  add(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error('Cannot add money with different currencies');
    }
    return new Money(this.amount + other.amount, this.currency);
  }

  subtract(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error('Cannot subtract money with different currencies');
    }
    return new Money(this.amount - other.amount, this.currency);
  }

  multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currency);
  }

  divide(divisor: number): Money {
    if (divisor === 0) {
      throw new Error('Cannot divide by zero');
    }
    return new Money(this.amount / divisor, this.currency);
  }

  isGreaterThan(other: Money): boolean {
    if (this.currency !== other.currency) {
      throw new Error('Cannot compare money with different currencies');
    }
    return this.amount > other.amount;
  }

  isLessThan(other: Money): boolean {
    if (this.currency !== other.currency) {
      throw new Error('Cannot compare money with different currencies');
    }
    return this.amount < other.amount;
  }

  isEqualTo(other: Money): boolean {
    if (this.currency !== other.currency) {
      throw new Error('Cannot compare money with different currencies');
    }
    return this.amount === other.amount;
  }

  isZero(): boolean {
    return this.amount === 0;
  }

  isPositive(): boolean {
    return this.amount > 0;
  }

  isNegative(): boolean {
    return this.amount < 0;
  }

  getFormatted(): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: this.currency
    }).format(this.amount);
  }

  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency;
  }

  toString(): string {
    return this.getFormatted();
  }
}

export class Address {
  private readonly addressLine1: string;
  private readonly addressLine2?: string;
  private readonly city: string;
  private readonly state?: string;
  private readonly country: string;
  private readonly postalCode?: string;
  private readonly coordinates?: Coordinates;

  private constructor(props: AddressProps) {
    this.addressLine1 = props.addressLine1;
    this.addressLine2 = props.addressLine2;
    this.city = props.city;
    this.state = props.state;
    this.country = props.country;
    this.postalCode = props.postalCode;
    this.coordinates = props.coordinates;
  }

  static create(props: AddressProps): Address {
    if (!props.addressLine1 || !props.city || !props.country) {
      throw new Error('Address must have at least address line 1, city, and country');
    }
    return new Address(props);
  }

  getAddressLine1(): string {
    return this.addressLine1;
  }

  getAddressLine2(): string | undefined {
    return this.addressLine2;
  }

  getCity(): string {
    return this.city;
  }

  getState(): string | undefined {
    return this.state;
  }

  getCountry(): string {
    return this.country;
  }

  getPostalCode(): string | undefined {
    return this.postalCode;
  }

  getCoordinates(): Coordinates | undefined {
    return this.coordinates;
  }

  getFullAddress(): string {
    let address = this.addressLine1;
    if (this.addressLine2) {
      address += `, ${this.addressLine2}`;
    }
    address += `, ${this.city}`;
    if (this.state) {
      address += `, ${this.state}`;
    }
    if (this.postalCode) {
      address += ` ${this.postalCode}`;
    }
    address += `, ${this.country}`;
    return address;
  }

  equals(other: Address): boolean {
    return (
      this.addressLine1 === other.addressLine1 &&
      this.addressLine2 === other.addressLine2 &&
      this.city === other.city &&
      this.state === other.state &&
      this.country === other.country &&
      this.postalCode === other.postalCode
    );
  }

  toString(): string {
    return this.getFullAddress();
  }
}

export interface AddressProps {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  country: string;
  postalCode?: string;
  coordinates?: Coordinates;
}

export class Coordinates {
  private readonly latitude: number;
  private readonly longitude: number;

  private constructor(latitude: number, longitude: number) {
    if (latitude < -90 || latitude > 90) {
      throw new Error('Latitude must be between -90 and 90');
    }
    if (longitude < -180 || longitude > 180) {
      throw new Error('Longitude must be between -180 and 180');
    }
    this.latitude = latitude;
    this.longitude = longitude;
  }

  static create(latitude: number, longitude: number): Coordinates {
    return new Coordinates(latitude, longitude);
  }

  getLatitude(): number {
    return this.latitude;
  }

  getLongitude(): number {
    return this.longitude;
  }

  calculateDistance(other: Coordinates): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(other.latitude - this.latitude);
    const dLon = this.toRadians(other.longitude - this.longitude);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(this.latitude)) * Math.cos(this.toRadians(other.latitude)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  equals(other: Coordinates): boolean {
    return this.latitude === other.latitude && this.longitude === other.longitude;
  }

  toString(): string {
    return `${this.latitude}, ${this.longitude}`;
  }
}

export class Rating {
  private readonly value: number;

  private constructor(value: number) {
    if (value < 0 || value > 5) {
      throw new Error('Rating must be between 0 and 5');
    }
    this.value = Math.round(value * 10) / 10; // Round to 1 decimal place
  }

  static create(value: number): Rating {
    return new Rating(value);
  }

  static isValid(value: number): boolean {
    return value >= 0 && value <= 5;
  }

  getValue(): number {
    return this.value;
  }

  getStars(): string {
    const fullStars = Math.floor(this.value);
    const hasHalfStar = this.value % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    return '★'.repeat(fullStars) + 
           (hasHalfStar ? '☆' : '') + 
           '☆'.repeat(emptyStars);
  }

  isExcellent(): boolean {
    return this.value >= 4.5;
  }

  isGood(): boolean {
    return this.value >= 3.5 && this.value < 4.5;
  }

  isAverage(): boolean {
    return this.value >= 2.5 && this.value < 3.5;
  }

  isPoor(): boolean {
    return this.value >= 1.5 && this.value < 2.5;
  }

  isVeryPoor(): boolean {
    return this.value < 1.5;
  }

  equals(other: Rating): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value.toString();
  }
}
