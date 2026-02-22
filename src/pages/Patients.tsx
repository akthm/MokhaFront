import { useEffect, useState, useMemo } from 'react'
import { api } from '../lib/http'
import type { Patient } from '../types/patient'
import Modal from '../components/Modal'
import PatientForm from '../components/PatientForm'
import SearchBar from '../components/SearchBar'
import ConfirmDialog from '../components/ConfirmDialog'
import AddPatientButton from '../components/AddPatientButton'
import { toast } from 'react-toastify'

export default function Patients() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean
    patient: Patient | null
    isLoading: boolean
  }>({
    isOpen: false,
    patient: null,
    isLoading: false
  })

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        setLoading(true)
        setError(null)
        const data = await api<Patient[]>('/api/patients')
        console.log(data) // TODO  REMOVE
        setPatients(data)
      } catch (err: unknown) {
        console.error('Failed to fetch patients:', err)
        let msg = 'Failed to fetch patients'
        const apiErr = err as { status?: number }
        if (apiErr.status === 401) {
          msg = 'Unauthorized. Please log in again.'
        } else if (apiErr.status === 500) {
          msg = 'Server error while fetching patients.'
        }
        setError(msg)
      } finally {
        setLoading(false)
      }
    }

    fetchPatients()
  }, [])

  // Filter patients based on search query
  const filteredPatients = useMemo(() => {
    console.log('Filtering patients with query:', searchQuery)
    console.log(`Current patients: ${patients}`)
    if (!searchQuery.trim()) return patients
    
    const query = searchQuery.toLowerCase().trim()
    return patients.filter(patient => 
      patient.name.toLowerCase().includes(query) ||
      (patient.phone && patient.phone.toLowerCase().includes(query)) ||
      (patient.email && patient.email.toLowerCase().includes(query))
    )
  }, [patients, searchQuery])
  filteredPatients.map( (obj) => console.log(obj) );

  // Handle patient form submission
  const handlePatientSubmit = async (patientData: Patient) => {
    try {
      setIsSubmitting(true)
      
      if (editingPatient) {
        // Update existing patient
        const updatedPatient = await api<Patient>(`/api/patients/${editingPatient.id}`, {
          method: 'PUT',
          body: JSON.stringify(patientData)
        })
        
        setPatients(prev => 
          prev.map(p => p.id === editingPatient.id ? updatedPatient : p)
        )
      } else {
        // Add new patient
        const newPatient = await api<Patient>('/api/patients', {
          method: 'POST',
          body: JSON.stringify(patientData)
        })
        
        setPatients(prev => [newPatient, ...prev])
      }
      
      // Close modal and reset state
      setIsModalOpen(false)
      setEditingPatient(null)
      toast.success(editingPatient ? 'Patient updated successfully' : 'Patient added successfully')

    } catch (err: unknown) {
      console.error('Failed to save patient:', err)
      setError((err as { message?: string }).message || 'Failed to save patient')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle patient deletion
  const handleDeletePatient = async (patient: Patient) => {
    setDeleteConfirm({
      isOpen: true,
      patient,
      isLoading: false
    })
  }

  const confirmDeletePatient = async () => {
    if (!deleteConfirm.patient) return
    
    try {
      setDeleteConfirm(prev => ({ ...prev, isLoading: true }))
      
      await api(`/api/patients/${deleteConfirm.patient.id}`, {
        method: 'DELETE'
      })
      
      setPatients(prev => prev.filter(p => p.id !== deleteConfirm.patient!.id))
      setDeleteConfirm({ isOpen: false, patient: null, isLoading: false })
    } catch (err: unknown) {
      console.error('Failed to delete patient:', err)
      setError((err as { message?: string }).message || 'Failed to delete patient')
      setDeleteConfirm(prev => ({ ...prev, isLoading: false }))
    }
  }

  // Handle edit patient
  const handleEditPatient = (patient: Patient) => {
    setEditingPatient(patient)
    setIsModalOpen(true)
  }

  // Handle add new patient
  const handleAddPatient = () => {
    setEditingPatient(null)
    setIsModalOpen(true)
  }

  // Close modal handler
  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingPatient(null)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-neutral-600 dark:text-neutral-400">Loading patients...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4">
        <h2 className="text-red-800 dark:text-red-200 font-semibold mb-2">Error</h2>
        <p className="text-red-600 dark:text-red-300">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header with search and add button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Patients</h1>
          <div className="text-sm text-neutral-600 dark:text-neutral-400">
            {filteredPatients.length} of {patients.length} patient{patients.length !== 1 ? 's' : ''}
            {searchQuery && ` matching "${searchQuery}"`}
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBar
            onSearch={setSearchQuery}
            placeholder="Search by name or phone..."
            className="w-full sm:w-80"
          />
          <AddPatientButton onClick={handleAddPatient} />
        </div>
      </div>

      {/* Patients table */}
      <div className="rounded-2xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {filteredPatients.length === 0 ? (
          <div className="p-8 text-center">
            <div className="text-neutral-500 dark:text-neutral-400">
              {searchQuery ? 'No patients found matching your search' : 'No patients found'}
            </div>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="mt-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800">
                  <th className="text-left p-4 font-semibold">Name</th>
                  <th className="text-left p-4 font-semibold">Email</th>
                  <th className="text-left p-4 font-semibold">Phone</th>
                  <th className="text-left p-4 font-semibold">Date of Birth</th>
                  <th className="text-right p-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-neutral-500 dark:text-neutral-400">
                      No patients found
                    </td>
                  </tr>
                )}
                {filteredPatients.map((patient, index) => (
                  <tr 
                    key={patient.id} 
                    className={`${
                      index !== filteredPatients.length - 1 
                        ? 'border-b border-neutral-200 dark:border-neutral-800' 
                        : ''
                    } hover:bg-neutral-50 dark:hover:bg-neutral-900/50`}
                  >
                    <td className="p-4 font-medium">{patient.name}</td>
                    <td className="p-4 text-neutral-600 dark:text-neutral-400">
                      {patient.email || '-'}
                    </td>
                    <td className="p-4 text-neutral-600 dark:text-neutral-400">
                      {patient.phone || '-'}
                    </td>
                    <td className="p-4 text-neutral-600 dark:text-neutral-400">
                      {patient.dateOfBirth || '-'}
                    </td>
                    <td className="p-4">
                      <div className="flex justify-end space-x-2">
                        {/* Edit button */}
                        <button
                          onClick={() => handleEditPatient(patient)}
                          className="p-2 text-neutral-500 hover:text-blue-600 dark:text-neutral-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                          title="Edit patient"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        
                        {/* Delete button */}
                        <button
                          onClick={() => handleDeletePatient(patient)}
                          className="p-2 text-neutral-500 hover:text-red-600 dark:text-neutral-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                          title="Delete patient"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Patient Form Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingPatient ? 'Edit Patient' : 'Add New Patient'}
        size="lg"
      >
        <PatientForm
          patient={editingPatient}
          onSubmit={handlePatientSubmit}
          onCancel={handleCloseModal}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        onConfirm={confirmDeletePatient}
        onCancel={() => setDeleteConfirm({ isOpen: false, patient: null, isLoading: false })}
        title="Delete Patient"
        message={`Are you sure you want to delete ${deleteConfirm.patient?.name}? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        isLoading={deleteConfirm.isLoading}
      />
    </div>
  )
}
