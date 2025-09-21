import { useState } from 'react'
import StatCard from '../components/StatCard'
import AddPatientButton from '../components/AddPatientButton'
import Modal from '../components/Modal'
import PatientForm from '../components/PatientForm'
import { api } from '../lib/jwt-http'
import type { Patient } from '../types/patient'

export default function Dashboard() {
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleAddPatient = () => {
    setIsPatientModalOpen(true)
  }

  const handlePatientSubmit = async (patientData: Omit<Patient, 'id'> & { id?: string | number }) => {
    try {
      setIsSubmitting(true)
      console.log(patientData)
      await api('/api/add_patient', {
        method: 'POST',
        body: JSON.stringify(patientData)
      })
      
      setIsPatientModalOpen(false)
      // Optionally show success message or refresh data
    } catch (err: any) {
      console.error('Failed to add patient:', err)
      // Handle error - could show toast notification
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCloseModal = () => {
    setIsPatientModalOpen(false)
  }

return (
<div className="space-y-4">
    {/* Header with Add Patient button */}
    <div className="flex items-center justify-between">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <AddPatientButton onClick={handleAddPatient} size="sm" />
    </div>

    {/* KPI grid (mobile-first) */}
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
    <StatCard title="Revenue" value="$24.3k" hint="This week" />
    <StatCard title="Orders" value={312} hint="+12% WoW" />
    <StatCard title="Users" value="8,942" hint="Active" />
    <StatCard title="Churn" value="2.1%" hint="-0.3%" />
    </div>


    {/* Recent activity */}
    <section className="rounded-2xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-4">
        <h2 className="text-base font-semibold mb-2">Recent Activity</h2>
        <ul className="space-y-2">
        {['Generated weekly report', 'Synced payments provider', 'Updated pricing tiers'].map((item, i) => (
        <li key={i} className="flex items-center text-sm text-neutral-700 dark:text-neutral-300">
        <span className="w-2 h-2 rounded-full bg-brand mr-3" />
        {item}
        </li>
        ))}
        </ul>
    </section>

    {/* User table */}

    {/* Patient Form Modal */}
    <Modal
      isOpen={isPatientModalOpen}
      onClose={handleCloseModal}
      title="Add New Patient"
      size="lg"
    >
      <PatientForm
        onSubmit={handlePatientSubmit}
        onCancel={handleCloseModal}
        isLoading={isSubmitting}
      />
    </Modal>
</div>
)
}