import { AdmissionRecord, CareSeverity, HospitalRecord, ReferralRecord, ReferralStatus, RegistryState } from '../types/emergency'

const STORAGE_KEY = 'algoresq_registry_v1'

function defaultState(): RegistryState {
  return {
    hospitals: [],
    admissions: [],
    referrals: [],
  }
}

export function loadRegistry(): RegistryState {
  if (typeof window === 'undefined') return defaultState()
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return defaultState()

  try {
    const parsed = JSON.parse(raw) as RegistryState
    return {
      hospitals: parsed.hospitals ?? [],
      admissions: parsed.admissions ?? [],
      referrals: parsed.referrals ?? [],
    }
  } catch {
    return defaultState()
  }
}

export function saveRegistry(state: RegistryState): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function upsertHospital(record: HospitalRecord): RegistryState {
  const state = loadRegistry()
  const existingIndex = state.hospitals.findIndex((h) => h.address === record.address)

  if (existingIndex >= 0) {
    state.hospitals[existingIndex] = record
  } else {
    state.hospitals.push(record)
  }

  saveRegistry(state)
  return state
}

export function addAdmission(record: AdmissionRecord): RegistryState {
  const state = loadRegistry()
  state.admissions.unshift(record)
  saveRegistry(state)
  return state
}

export function addReferral(record: ReferralRecord): RegistryState {
  const state = loadRegistry()
  const existingIndex = state.referrals.findIndex((r) => r.id === record.id)

  if (existingIndex >= 0) {
    state.referrals[existingIndex] = record
  } else {
    state.referrals.unshift(record)
  }

  saveRegistry(state)
  return state
}

export function updateReferralStatus(id: number, status: ReferralStatus, txId?: string): RegistryState {
  const state = loadRegistry()
  state.referrals = state.referrals.map((referral) =>
    referral.id === id
      ? {
          ...referral,
          status,
          lastTxId: txId,
        }
      : referral,
  )
  saveRegistry(state)
  return state
}

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const toRadians = (value: number) => (value * Math.PI) / 180
  const earthRadiusKm = 6371
  const dLat = toRadians(bLat - aLat)
  const dLng = toRadians(bLng - aLng)
  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)

  const value =
    sinLat * sinLat + Math.cos(toRadians(aLat)) * Math.cos(toRadians(bLat)) * sinLng * sinLng

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(value))
}

export function recommendHospital(
  hospitals: HospitalRecord[],
  patientLat: number,
  patientLng: number,
  severity: CareSeverity,
  requiresSpecialist: boolean,
): HospitalRecord | null {
  const minimumBeds = severity === 'high' ? 1 : 0

  const candidates = hospitals
    .filter((hospital) => hospital.availableBeds > minimumBeds)
    .filter((hospital) => (requiresSpecialist ? hospital.hasSpecialist : true))
    .sort((a, b) => {
      const distanceA = haversineKm(patientLat, patientLng, a.lat, a.lng)
      const distanceB = haversineKm(patientLat, patientLng, b.lat, b.lng)
      const scoreA = distanceA - a.availableBeds * 0.5
      const scoreB = distanceB - b.availableBeds * 0.5
      return scoreA - scoreB
    })

  return candidates[0] ?? null
}
