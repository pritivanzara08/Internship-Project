import bcrypt from "bcryptjs";
import { IUser } from "@/types/User";

export interface IUserDocument extends IUser, Document {
  comparePassword(candidate: string): Promise<boolean>;
}

const UserSchema = new Schema<IUserDocument>(
  {
    email: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
      lowercase: true,
      index: true
    },
    password: { type: String },
    name: { type: String },
    firstName: { type: String },
    lastName: { type: String },
    address: { type: String },
    landmark: { type: String },
    city: { type: String },
    state: { type: String },
    pinCode: { type: String },
    country: { type: String },
    contactNo: {
      type: String,
      unique: true,
      sparse: true
    },
    referral: { type: String },

    role: {
      type: String,
      enum: ["admin", "customer"],
      default: "customer"
    },

    otp: { type: String },
    otpExpiry: { type: Date },
    isVerified: {
      type: Boolean,
      default: false
    },
  },
  {
    timestamps: true,
  }
);

UserSchema.methods.comparePassword = async function (
  this: IUserDocument,
  candidate: string
) {
  return bcrypt.compare(candidate, this.password);
};