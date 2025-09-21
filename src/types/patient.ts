export interface Patient {
  id?: string | number
  name: string
  email?: string
  phone?: string
  dateOfBirth?: string
  address?: string
  emergencyContact?: string
}

export type CreatePatientData = Omit<Patient, 'id'>
export type UpdatePatientData = Omit<Patient, 'id'> & { id: string | number }
