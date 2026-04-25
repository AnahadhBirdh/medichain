export type CareSeverity = 'low' | 'medium' | 'high'

export interface HospitalRecord {
  address: string
  name: string
  location: string
  availableBeds: number
  hasSpecialist: boolean
  lat: number
  lng: number
  updatedAt: string
  source: 'onchain' | 'local'
  lastTxId?: string
}

export interface AdmissionRecord {
  patientHashHex: string
  patientLabel: string
  admittedAt: string
  hospitalAddress: string
  medicalDataHash: string
  severity: CareSeverity
}

export type ReferralStatus = 'Pending' | 'Accepted' | 'Rejected'

export interface ReferralRecord {
  id: number
  patientHashHex: string
  fromHospital: string
  toHospital: string
  medicalDataHash: string
  status: ReferralStatus
  timestamp: string
  severity: CareSeverity
  lastTxId?: string
}

export interface RegistryState {
  hospitals: HospitalRecord[]
  admissions: AdmissionRecord[]
  referrals: ReferralRecord[]
}
