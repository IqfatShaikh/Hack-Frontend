/**
 * Predefined role-scoped demonstration responses for AQUANEX AI Voice Assistant.
 * Every response explicitly identifies sample/simulated data and avoids claiming live API access.
 */

const CITIZEN_DEMO = (text) => {
  const q = text.toLowerCase();

  if (q.includes('indiranagar') || (q.includes('road') && !q.includes('nearby'))) {
    return {
      transcript:
        'Sample UI Draft Ready: I have prepared a water leakage report for Indiranagar Main Road (Category: WATER_LEAKAGE). Would you like to review and confirm this demo draft?',
      summaryCard: {
        title: 'Prepared Leakage Draft (Demo Only)',
        items: [
          'Category: WATER_LEAKAGE',
          'Location: Indiranagar Main Road (Sample Pin)',
          'Submission Mode: UI Preview Only',
        ],
      },
      confirmation: {
        actionType: 'SUBMIT_LEAKAGE_REPORT',
        title: 'Submit Water Leakage Report (Demo)',
        prompt:
          'Confirm submitting this sample WATER_LEAKAGE report for Indiranagar Main Road in local UI demo state?',
        subject: 'Indiranagar Main Road leakage draft',
        routeHref: '/citizen/report-issue?category=WATER_LEAKAGE',
        routeLabel: 'Open Full Report Form',
      },
      followUps: ['Track my complaint', 'Book a water tanker'],
    };
  }

  if (q.includes('leak') || q.includes('pipe') || q.includes('contamination') || q.includes('flood')) {
    const isFlood = q.includes('flood');
    const isPipe = q.includes('pipe');
    return {
      transcript: isFlood
        ? 'Sample Demo Assistant: I can help you prepare a flooding report. Please share the street or landmark location (or confirm a sample draft below).'
        : isPipe
          ? 'Sample Demo Assistant: I can prepare a DAMAGED_PIPELINE report. Please tell me the street location — for example, "Near Indiranagar Main Road".'
          : 'Sample Demo Assistant: I can help you report a water leakage. Please provide the location — for example, "Near Indiranagar Main Road".',
      confirmation: isFlood
        ? {
            actionType: 'SUBMIT_FLOODING_REPORT',
            title: 'Submit Flooding Report (Demo)',
            prompt:
              'Confirm preparing a sample FLOODING incident draft near Defence Colony in local UI preview?',
            routeHref: '/citizen/report-issue?category=FLOODING',
            routeLabel: 'Open Report Form',
          }
        : null,
      followUps: ['Near Indiranagar Main Road', 'Track my complaint'],
    };
  }

  if (q.includes('track') || q.includes('complaint') || q.includes('status')) {
    return {
      transcript:
        'Sample Citizen Record: You have 3 sample complaints (2 active, 1 resolved). Incident #204 at 100 Feet Road & 12th Main Junction is currently IN PROGRESS.',
      summaryCard: {
        title: 'My Sample Complaints',
        items: [
          '#204 • Water Leakage — IN PROGRESS (Vikram Singh on site)',
          '#208 • Damaged Pipeline — ASSIGNED',
          '#198 • Water Leakage — RESOLVED',
        ],
        routeHref: '/citizen/my-complaints',
        routeLabel: 'Open My Complaints',
      },
      followUps: ['Find nearby reports', 'Book a water tanker'],
    };
  }

  if (q.includes('tanker') || q.includes('book')) {
    return {
      transcript:
        'Sample Fleet Check: Potable tanker AQX-TANKER-01 (10,000 L max) is listed as available in Indiranagar Zone 4. Would you like to confirm a sample 5,000 L booking request?',
      confirmation: {
        actionType: 'CONFIRM_TANKER_BOOKING',
        title: 'Confirm Sample Tanker Booking (Demo)',
        prompt:
          'Confirm queuing a sample 5,000 L POTABLE water tanker request in UI demo mode? (Status milestones only; no real dispatch.)',
        routeHref: '/citizen/tanker-booking',
        routeLabel: 'Open Tanker Booking',
      },
      followUps: ['Check water quality', 'Track my complaint'],
    };
  }

  if (q.includes('quality') || q.includes('ph') || q.includes('turbidity')) {
    return {
      transcript:
        'Simulated Citizen Telemetry: Latest Zone 4 readings show pH 7.24, TDS 268 ppm, Residual Chlorine 0.42 mg/L, and Turbidity 4.18 NTU (Warning — requires inspection). Note: Basic sensors do not certify drinking-water safety.',
      summaryCard: {
        title: 'Water Quality Snapshot (SIMULATED)',
        items: [
          'pH: 7.24 pH (Normal Reading)',
          'Turbidity: 4.18 NTU (Warning — Inspection Recommended)',
          'TDS: 268 ppm | Chlorine: 0.42 mg/L',
        ],
        routeHref: '/citizen/water-quality',
        routeLabel: 'View Water Quality',
      },
      followUps: ['Check water level in my locality', 'Find nearby reports'],
    };
  }

  if (q.includes('level') || q.includes('reservoir') || q.includes('tank')) {
    return {
      transcript:
        'Simulated Reservoir Status: Indiranagar Overhead Reservoir #2 is at 34.5% (Warning threshold below 40%). All telemetry shown is simulated.',
      summaryCard: {
        title: 'Water Level Snapshot (SIMULATED)',
        items: ['Level: 34.5% (172.5 cm)', 'Status: WARNING (< 40%)', 'Updated: 11:35 UTC'],
        routeHref: '/citizen/water-quality',
        routeLabel: 'View Water Telemetry',
      },
      followUps: ['Book a water tanker', 'Check water quality'],
    };
  }

  if (q.includes('nearby') || q.includes('map')) {
    return {
      transcript:
        'Sample Locality Alerts: There are 4 sanitized nearby incident reports in Indiranagar Zone 4, including 100 Feet Road Valve Leakage (#204) and 11th Cross Turbidity Advisory (#304).',
      summaryCard: {
        title: 'Nearby Sample Reports',
        items: [
          '#301 • Water Leakage — 0.4 km away (IN PROGRESS)',
          '#304 • Suspected Contamination — 1.4 km away (UNDER REVIEW)',
        ],
        routeHref: '/citizen/nearby-reports',
        routeLabel: 'Open Nearby Map',
      },
      followUps: ['Report a water leakage near my house', 'Read my recent notifications'],
    };
  }

  if (q.includes('notification') || q.includes('alert')) {
    return {
      transcript:
        'Sample Notifications: You have 2 unread alerts — Incident #204 ground crew arrival update and Tanker Booking AQX-BK-000501 approval notice.',
      summaryCard: {
        title: 'Unread Sample Alerts (2)',
        items: [
          'Ground Team On Site — Incident #204',
          'Tanker Booking #AQX-BK-000501 Approved',
        ],
        routeHref: '/citizen/notifications',
        routeLabel: 'Open Notifications',
      },
      followUps: ['Track my complaint'],
    };
  }

  return {
    transcript:
      'Hello! I am the AQUANEX Citizen Demo Assistant (sample mode). Try asking me to report a water leakage, track your complaints, book a tanker, or check simulated water quality.',
    followUps: ['Report a water leakage near my house', 'Track my complaint', 'Check water quality'],
  };
};

const GROUND_TEAM_DEMO = (text) => {
  const q = text.toLowerCase();

  if (q.includes('start') || q.includes('begin') || q.includes('repair')) {
    if (q.includes('history') || q.includes('completed')) {
      return {
        transcript:
          'Sample Repair History: You have 2 verified completed jobs logged — #196 (Defence Colony Chamber Seal) and #189 (4th Main 100mm Stainless Clamp).',
        summaryCard: {
          title: 'Verified Repair History (Sample)',
          items: [
            '#196 • Defence Colony Park Gate — Verified RESOLVED (Dec 13)',
            '#189 • 4th Main Corner — Verified CLOSED (Dec 11)',
          ],
          routeHref: '/ground-team/repair-history',
          routeLabel: 'Open Repair History',
        },
        followUps: ['Show my assigned tasks', 'Start an inspection'],
      };
    }

    return {
      transcript:
        'I can prepare the status transition for Incident #211 (6th Main Service Lane HDPE Pipe) to IN_PROGRESS. Please confirm before proceeding in this demo.',
      confirmation: {
        actionType: 'START_GROUND_WORK',
        title: 'Start Assigned Field Repair (Demo)',
        prompt:
          'Confirm transitioning sample task TSK-211 (#211) from PENDING to IN_PROGRESS in local UI state? (Real task records are not modified.)',
        routeHref: '/ground-team/incidents/211',
        routeLabel: 'Open Incident #211',
      },
      followUps: ['Start an inspection', 'Show urgent incidents'],
    };
  }

  if (q.includes('inspect') || q.includes('observation')) {
    return {
      transcript:
        'Mobile Inspection Draft Ready: Select checklist findings, pipeline condition, and upload site photos for Incident #204. Confirm below to jump straight into the mobile inspection form.',
      confirmation: {
        actionType: 'COMPLETE_INSPECTION',
        title: 'Prepare Inspection Draft (Demo)',
        prompt:
          'Confirm preparing a sample inspection entry for Incident #204 (100 Feet Road Valve Leakage)?',
        routeHref: '/ground-team/inspection?taskId=204',
        routeLabel: 'Open Inspection Form',
      },
      followUps: ['Show my assigned tasks', 'View repair history'],
    };
  }

  if (q.includes('urgent') || q.includes('priority')) {
    return {
      transcript:
        'Sample Priority Queue: 3 high-priority assigned jobs are active in Indiranagar Zone 4 (#211 URGENT, #204 HIGH, #209 HIGH).',
      summaryCard: {
        title: 'Priority Assigned Tasks (Sample)',
        items: [
          '#211 • URGENT — Damaged 80mm HDPE Lateral (6th Main)',
          '#204 • HIGH — Active Valve Seam Leakage (100 Feet Rd)',
          '#209 • HIGH — Turbid Supply Hydrant Flush (11th Cross)',
        ],
        routeHref: '/ground-team/incidents',
        routeLabel: 'Open Assigned Incidents',
      },
      followUps: ['Start the leakage repair', 'Start an inspection'],
    };
  }

  if (q.includes('notification') || q.includes('instruction')) {
    return {
      transcript:
        'Sample Field Alerts: You have 2 unread alerts — Urgent Assignment #211 and an Admin advisory regarding Zone 4 valve isolation photos.',
      summaryCard: {
        title: 'Unread Field Notifications (2)',
        items: [
          'URGENT_ALERT: Assignment #211 (6th Main Service Lane)',
          'ADMIN_INSTRUCTION: Pre/Post Isolation Photo Protocol',
        ],
        routeHref: '/ground-team/notifications',
        routeLabel: 'Open Notifications',
      },
      followUps: ['Show my assigned tasks'],
    };
  }

  if (q.includes('task') || q.includes('pending') || q.includes('assigned')) {
    return {
      transcript:
        'Sample Field Roster (GT-IND-04): You currently have 3 tasks queued or in progress today (PENDING: #211, ASSIGNED: #209, IN_PROGRESS: #204), plus 1 awaiting verification (#201).',
      summaryCard: {
        title: 'Assigned Field Tasks (Sample)',
        items: [
          'TSK-211 (#211) — PENDING • URGENT • Today 2:00 PM',
          'TSK-209 (#209) — ASSIGNED • HIGH • Today 4:00 PM',
          'TSK-204 (#204) — IN PROGRESS • HIGH • On Site',
        ],
        routeHref: '/ground-team/my-tasks',
        routeLabel: 'Open My Tasks',
      },
      followUps: ['Start the leakage repair', 'Start an inspection'],
    };
  }

  return {
    transcript:
      'Ground Team Assistant ready (Demo Mode). Ask to view assigned tasks, urgent incidents, start a repair, or prepare a mobile inspection.',
    followUps: ['Show my assigned tasks', 'Show urgent incidents', 'Start an inspection'],
  };
};

const LOCALITY_HEAD_DEMO = (text) => {
  const q = text.toLowerCase();

  if (q.includes('assign') || q.includes('officer') || q.includes('member')) {
    return {
      transcript:
        'I found 2 available officers in Indiranagar Zone 4 (Ananya Rao at 30% workload and Karthik Verma at 48% workload). Note: Vikram Singh is marked high-workload (85%). Please select an officer below before confirming.',
      confirmation: {
        actionType: 'ASSIGN_GROUND_TEAM',
        title: 'Assign Ground Team Officer (Demo)',
        prompt:
          'Select an available Zone 4 officer for critical Incident #214 (100 Feet Road ESI Hospital). Updates local demo state only.',
        subject: 'Incident #214',
        officers: [
          { employeeId: 'GT-IND-07', name: 'Ananya Rao', availability: 'AVAILABLE', workloadPercent: 30 },
          { employeeId: 'GT-IND-09', name: 'Karthik Verma', availability: 'AVAILABLE', workloadPercent: 48 },
        ],
        routeHref: '/locality-head/assignments',
        routeLabel: 'Open Assignments',
      },
      followUps: ['Check ground team officer workloads', 'Show locality statistics'],
    };
  }

  if (q.includes('tanker') || q.includes('booking')) {
    return {
      transcript:
        'Sample Tanker Queue: 2 bookings are PENDING review in Zone 4 (BK-501 for 5,000 L potable and BK-503 for 4,000 L potable). Two Zone 4 tankers are available.',
      confirmation: {
        actionType: 'APPROVE_TANKER_BOOKING',
        title: 'Approve Sample Tanker Booking BK-501 (Demo)',
        prompt:
          'Confirm approving demo booking BK-501 (5,000 L Potable) and allocating AQX-TANKER-01 in local UI state?',
        routeHref: '/locality-head/tankers',
        routeLabel: 'Manage Tankers',
      },
      followUps: ['Show locality statistics', 'Check sensor alerts'],
    };
  }

  if (q.includes('sensor') || q.includes('alert') || q.includes('quality') || q.includes('level')) {
    return {
      transcript:
        'Simulated Zone 4 Telemetry: SENSOR-001 (Main Feeder Flow) is CRITICAL at 142.8 L/min, SENSOR-006 is OFFLINE, Overhead Reservoir #2 is at 34.5% (WARNING), and Turbidity on SENSOR-003 is 4.18 NTU (WARNING).',
      summaryCard: {
        title: 'Zone 4 Sensor Alerts (SIMULATED)',
        items: [
          'SENSOR-001 • CRITICAL — 142.8 L/min Water Flow',
          'SENSOR-006 • CRITICAL — Node Offline (18% Battery)',
          'SENSOR-002 • WARNING — 34.5% Reservoir Level',
        ],
        routeHref: '/locality-head/sensors',
        routeLabel: 'Open Sensor Monitoring',
      },
      followUps: ['Assign a ground team member', 'View tanker bookings'],
    };
  }

  if (q.includes('workload')) {
    return {
      transcript:
        'Sample Officer Workloads: Ananya Rao is at 30% (1 active), Karthik Verma is at 48% (2 active), Deepak Nair is On Leave, and Vikram Singh is at 85% (High Workload Alert — 4 active).',
      summaryCard: {
        title: 'Zone 4 Roster Summary (Sample)',
        items: [
          'Ananya Rao (GT-IND-07) — AVAILABLE • 30% Load',
          'Karthik Verma (GT-IND-09) — AVAILABLE • 48% Load',
          'Vikram Singh (GT-IND-04) — BUSY • 85% High Load',
        ],
        routeHref: '/locality-head/ground-team',
        routeLabel: 'Open Ground Team Roster',
      },
      followUps: ['Assign a ground team member'],
    };
  }

  if (q.includes('critical') || q.includes('incident') || q.includes('pending') || q.includes('stat')) {
    return {
      transcript:
        'Sample Zone 4 Overview (Indiranagar Zone 4): There are 7 total sample incidents — 2 pending/unassigned complaints (#214 URGENT, #209 HIGH), 3 active assignments, 2 completed repairs, and 2 simulated critical sensor alerts.',
      summaryCard: {
        title: 'Indiranagar Zone 4 Summary (Simulated)',
        items: [
          'Pending / Unassigned: 2 (#214 URGENT, #209 HIGH)',
          'Active Field Jobs: 3 (1 Awaiting Verification)',
          'Critical Simulated Sensor Alerts: 2',
        ],
        routeHref: '/locality-head/incidents',
        routeLabel: 'Review Incidents',
      },
      followUps: ['Assign a ground team member', 'Check sensor alerts', 'View tanker bookings'],
    };
  }

  return {
    transcript:
      'Locality Head Assistant ready (Demo Mode). Ask for locality statistics, critical incidents, officer workloads, simulated sensor alerts, or tanker approvals.',
    followUps: ['Show locality statistics', 'Review critical incidents', 'Assign a ground team member'],
  };
};

const ADMIN_DEMO = (text) => {
  const q = text.toLowerCase();

  if (q.includes('ai') || q.includes('risk') || q.includes('gemini')) {
    return {
      transcript:
        'Simulated AI Risk Summary: 4 sample analyses exist (1 CRITICAL score 86 for #214, 1 HIGH score 74 for #221) with 2 pending human Admin reviews. Remember: AI scores are estimates only and Gemini API is not connected.',
      confirmation: {
        actionType: 'APPROVE_AI_RECOMMENDATION',
        title: 'Approve Simulated AI Recommendation AI-001 (Demo)',
        prompt:
          'Record a demo human Admin acceptance for AI-001 (Incident #214, Estimated Score 86/100) in local UI state? (Advisory estimate only.)',
        routeHref: '/admin/ai-analysis/AI-001',
        routeLabel: 'Open AI Review AI-001',
      },
      followUps: ['Show critical incidents', 'Check sensor health'],
    };
  }

  if (q.includes('sensor') || q.includes('health')) {
    return {
      transcript:
        'Simulated Platform Sensors: 5 of 6 sample sensors are ONLINE and 1 is OFFLINE (SENSOR-006). There are 3 CRITICAL alerts across Indiranagar Flow, Koramangala Sump Level (21%), and Offline Node #6.',
      summaryCard: {
        title: 'Platform Sensor Health (SIMULATED)',
        items: [
          'Online: 5 / 6 | Offline: 1 (SENSOR-006)',
          'Critical Alerts: 3 (SENSOR-001, SENSOR-004, SENSOR-006)',
          'Warning Alerts: 2 (SENSOR-002 Level, SENSOR-003 Turbidity)',
        ],
        routeHref: '/admin/sensors',
        routeLabel: 'Open Sensor Management',
      },
      followUps: ['Show critical incidents', 'Generate a performance summary'],
    };
  }

  if (q.includes('critical') || q.includes('incident')) {
    return {
      transcript:
        'Sample Platform Incidents: 2 URGENT incidents (#214 Indiranagar Feeder Spray and #221 Koramangala 80ft Rd PVC Split) and 1 HIGH incident (#204) are active in the sample dataset.',
      summaryCard: {
        title: 'Critical Platform Incidents (Sample)',
        items: [
          '#214 • URGENT — Indiranagar Zone 4 (SUBMITTED)',
          '#221 • URGENT — Koramangala Block 3 (UNDER REVIEW)',
          '#204 • HIGH — Indiranagar Zone 4 (IN PROGRESS)',
        ],
        routeHref: '/admin/incidents',
        routeLabel: 'Open Incident Management',
      },
      followUps: ['Review AI risk analysis', 'Generate a performance summary'],
    };
  }

  if (q.includes('performance') || q.includes('report') || q.includes('summary') || q.includes('locality')) {
    return {
      transcript:
        'Sample Multi-Locality Comparison: Jayanagar Ward 11 leads at 82% resolved (9/11), Koramangala Block 3 is at 71% (10/14), Indiranagar Zone 4 is at 67% (12/18), and Andheri West Sector 2 is Inactive (5/9).',
      summaryCard: {
        title: 'Cross-Locality Performance (Simulated)',
        items: [
          'Jayanagar Ward 11: 9/11 Resolved (OPTIMAL)',
          'Koramangala Block 3: 10/14 Resolved (GOOD)',
          'Indiranagar Zone 4: 12/18 Resolved (STRONG)',
        ],
        routeHref: '/admin/reports',
        routeLabel: 'Open Reports & CSV Export',
      },
      followUps: ['Give me platform statistics', 'Review AI risk analysis'],
    };
  }

  if (q.includes('user') || q.includes('account')) {
    return {
      transcript:
        'Sample User Directory: 8 sample accounts across all 4 roles (1 ADMIN, 3 LOCALITY_HEAD, 3 GROUND_TEAM, 1 CITIZEN), with 1 inactive account (USER-008).',
      confirmation: {
        actionType: 'CHANGE_USER_STATUS',
        title: 'Review Inactive Account USER-008 (Demo)',
        prompt:
          'Confirm reviewing/toggling demo account status for USER-008 in local UI preview?',
        routeHref: '/admin/users',
        routeLabel: 'Open User Management',
      },
      followUps: ['Give me platform statistics'],
    };
  }

  if (q.includes('stat') || q.includes('overview') || q.includes('aquanex')) {
    return {
      transcript:
        'Here is your sample AQUANEX platform overview (simulated UI metrics): 8 registered sample users, 4 localities, 52 cumulative locality incidents, 16 pending incidents, 3 critical sensor alerts, 5/6 online sensors, and 4 active Ground Team officers.',
      summaryCard: {
        title: 'Platform Overview (Simulated Demo Data)',
        items: [
          'Total Sample Users: 8 | Localities: 4',
          'Cumulative Incidents: 52 (16 Pending)',
          'Critical Alerts: 3 | Online Sensors: 5/6 | Active Officers: 4/5',
        ],
        routeHref: '/admin',
        routeLabel: 'View Admin Dashboard',
      },
      followUps: ['Show critical incidents', 'Check sensor health', 'Review AI risk analysis'],
    };
  }

  return {
    transcript:
      'Admin Assistant ready (Demo Mode — OpenAI Realtime & Gemini not connected). Ask for platform statistics, critical incidents, sensor health, AI risk reviews, or performance reports.',
    followUps: ['Give me platform statistics', 'Show critical incidents', 'Review AI risk analysis'],
  };
};

export function generateDemoAssistantReply(role, inputText) {
  const normalizedRole = String(role || 'CITIZEN').toUpperCase();
  const text = String(inputText || '').trim();

  if (normalizedRole === 'GROUND_TEAM') {
    return GROUND_TEAM_DEMO(text);
  }
  if (normalizedRole === 'LOCALITY_HEAD') {
    return LOCALITY_HEAD_DEMO(text);
  }
  if (normalizedRole === 'ADMIN') {
    return ADMIN_DEMO(text);
  }
  return CITIZEN_DEMO(text);
}
