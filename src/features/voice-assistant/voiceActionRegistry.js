/**
 * Confirmation & Action Registry for Demo Voice Operations.
 *
 * In a live production implementation, every consequential operation requires explicit user
 * confirmation and backend RBAC enforcement before database mutation.
 * In this frontend-only phase, confirming updates only local demo transcript state.
 */

export const VOICE_ACTION_CATALOG = Object.freeze({
  SUBMIT_LEAKAGE_REPORT: {
    actionType: 'SUBMIT_LEAKAGE_REPORT',
    role: 'CITIZEN',
    title: 'Submit Water Leakage Report (Demo)',
    confirmLabel: 'Confirm Demo Report',
  },
  SUBMIT_FLOODING_REPORT: {
    actionType: 'SUBMIT_FLOODING_REPORT',
    role: 'CITIZEN',
    title: 'Submit Flooding Report (Demo)',
    confirmLabel: 'Confirm Demo Report',
  },
  CONFIRM_TANKER_BOOKING: {
    actionType: 'CONFIRM_TANKER_BOOKING',
    role: 'CITIZEN',
    title: 'Confirm Water Tanker Booking (Demo)',
    confirmLabel: 'Confirm Demo Booking',
  },
  START_GROUND_WORK: {
    actionType: 'START_GROUND_WORK',
    role: 'GROUND_TEAM',
    title: 'Start Assigned Field Repair (Demo)',
    confirmLabel: 'Confirm Start Work',
  },
  COMPLETE_INSPECTION: {
    actionType: 'COMPLETE_INSPECTION',
    role: 'GROUND_TEAM',
    title: 'Prepare Inspection Draft (Demo)',
    confirmLabel: 'Confirm Inspection Draft',
  },
  ASSIGN_GROUND_TEAM: {
    actionType: 'ASSIGN_GROUND_TEAM',
    role: 'LOCALITY_HEAD',
    title: 'Assign Ground Team Officer (Demo)',
    confirmLabel: 'Confirm Demo Assignment',
  },
  APPROVE_TANKER_BOOKING: {
    actionType: 'APPROVE_TANKER_BOOKING',
    role: 'LOCALITY_HEAD',
    title: 'Approve Tanker Booking (Demo)',
    confirmLabel: 'Confirm Demo Approval',
  },
  APPROVE_AI_RECOMMENDATION: {
    actionType: 'APPROVE_AI_RECOMMENDATION',
    role: 'ADMIN',
    title: 'Approve AI Risk Recommendation (Demo)',
    confirmLabel: 'Confirm Human Review',
  },
  CHANGE_USER_STATUS: {
    actionType: 'CHANGE_USER_STATUS',
    role: 'ADMIN',
    title: 'Update Account Activation Status (Demo)',
    confirmLabel: 'Confirm Status Change',
  },
});

export function buildDemoConfirmationOutcome(confirmation, selectedOfficer) {
  if (!confirmation) {
    return 'Demo action updated in local session state.';
  }
  if (confirmation.actionType === 'ASSIGN_GROUND_TEAM') {
    const officerLabel = selectedOfficer
      ? `${selectedOfficer.name} (${selectedOfficer.employeeId})`
      : 'selected Ground Team officer';
    return `Demo preview confirmed: ${officerLabel} selected for ${confirmation.subject || 'critical incident'}. No real backend assignment was created.`;
  }
  return `Demo preview confirmed: "${confirmation.title}" recorded locally in this session. Connect backend APIs to persist live operations.`;
}
