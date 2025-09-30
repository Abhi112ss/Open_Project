import mongoose, { Schema, model, models } from 'mongoose';

export interface ILead {
  _id: string;
  firstName: string;
  phone: string;
  notes?: string;
  agentId: mongoose.Types.ObjectId;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const LeadSchema = new Schema<ILead>(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      default: '',
    },
    agentId: {
      type: Schema.Types.ObjectId,
      ref: 'Agent',
      required: true,
    },
    status: {
      type: String,
      default: 'new',
      enum: ['new', 'contacted', 'qualified', 'converted', 'lost'],
    },
  },
  {
    timestamps: true,
  }
);

const Lead = models.Lead || model<ILead>('Lead', LeadSchema);

export default Lead;