/**
 * Generates realistic noisy official records containing all 6 PII classes
 * PLUS intentional non-Luhn 16-digit Order/Batch IDs and invalid IPv4 octets
 * to demonstrate false-positive prevention.
 */
export const OFFICIAL_SAMPLE_RECORD = `# MINISTRY OF CITIZEN SERVICES & DIGITAL INFRASTRUCTURE
# OFFICIAL INCIDENT & DISBURSEMENT AUDIT EXTRACT (SYNTHETIC SAMPLE)
# Exported: 2026-11-27 09:42:15 IST | Node: 10.24.18.92 | Gateway: 192.168.14.1

RecordID,CitizenName,Email,PrimaryPhone,PAN,AadhaarRef,CardOrOrderRef,ClientIP,Notes
REC-901,Aarav Deshmukh,aarav.deshmukh@nic-portal.gov.in,+91 98765 43210,ABCDE1234F,2345 6789 0123,4532-0192-8374-1238,172.16.254.1,"Primary applicant verified; repeat contact aarav.deshmukh@nic-portal.gov.in"
REC-902,Meera Krishnan,meera.k@civicmail.org,9811223344,BNZAA2318J,9876-5432-1098,5425233430109903,203.0.113.45,"Settlement approved via corporate card 5425233430109903; Batch ID: 9876-5432-1098-1120 (non-Luhn)"
REC-903,Vikramaditya Rao,v.rao+audit@finserve.co.in,+1 (415) 890-2311,QWERT9876K,345612349876,3782 822463 10005,198.51.100.77,"International escalation; Order Reference: 4111-2222-3333-4445 (non-Luhn), Invalid IP ignored: 256.300.12.9"
REC-904,Aarav Deshmukh,aarav.deshmukh@nic-portal.gov.in,+91-9876543210,ABCDE1234F,2345 6789 0123,4532-0192-8374-1238,172.16.254.1,"Duplicate log entry for pseudonymization verification; Batch Ref: 1234567890123450 (non-Luhn)"
REC-905,Priya Nair,priya.nair@health.gov.in,09845012345,LMNOP5678Z,5678 1234 9012,6011000990139424,10.0.0.254,"Clinic terminal IP 10.0.0.254; secondary email support@health.gov.in"
`;
