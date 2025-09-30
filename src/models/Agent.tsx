import { Schema, model, models } from 'mongoose';

export interface IAgent {
  _id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  isActive: boolean;
  leadsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const AgentSchema = new Schema<IAgent>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    leadsCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Agent = models.Agent || model<IAgent>('Agent', AgentSchema);

export default Agent;