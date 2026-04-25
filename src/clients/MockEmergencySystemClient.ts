import { EmergencySystemTypes } from './EmergencySystemClient';

export class MockEmergencySystemClient {
    private localState: any = {
        hospitals: {},
        patients: {},
        referrals: [],
        referralCounter: 0
    };

    constructor() {
        console.warn('USING MOCK EMERGENCY SYSTEM CLIENT');
        // Load from localStorage if available for persistence across reloads
        if (typeof localStorage !== 'undefined') {
            const saved = localStorage.getItem('mock_emergency_system');
            if (saved) {
                this.localState = JSON.parse(saved);
            }
        }
    }

    private saveState() {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem('mock_emergency_system', JSON.stringify(this.localState));
        }
    }

    public async resolveGlobalState() {
        return { referralCounter: this.localState.referralCounter };
    }

    readonly send = {
        registerHospital: async (args: any) => {
            console.log('Mock: registerHospital', args.args);
            const sender = args.sender.addr;
            this.localState.hospitals[sender] = {
                name: args.args.name,
                location: args.args.location,
                availableBeds: Number(args.args.availableBeds),
                hasSpecialist: args.args.hasSpecialist
            };
            this.saveState();
            return { return: undefined };
        },
        updateHospitalStatus: async (args: any) => {
            console.log('Mock: updateHospitalStatus', args.args);
            // In a real app we'd need the sender, here we might need to simulate it or pass it
            // For simplicity, we assume the last registered hospital is updating or similar
            // But the args has sender.
            const sender = args.sender.addr;
            if (this.localState.hospitals[sender]) {
                this.localState.hospitals[sender].availableBeds = Number(args.args.availableBeds);
                this.localState.hospitals[sender].hasSpecialist = args.args.hasSpecialist;
                this.saveState();
            }
            return { return: undefined };
        },
        checkInPatient: async (args: any) => {
            console.log('Mock: checkInPatient', args.args);
            const patientHash = args.args.patientHash.toString();
            this.localState.patients[patientHash] = {
                medicalDataHash: args.args.medicalDataHash,
                hospital: args.sender.addr,
                status: 'Admitted'
            };
            this.saveState();
            return { return: undefined };
        },
        createReferral: async (args: any) => {
            console.log('Mock: createReferral', args.args);
            const id = this.localState.referralCounter++;
            this.localState.referrals.push({
                id: id,
                from: args.sender.addr,
                to: args.args.toHospital,
                patientHash: args.args.patientHash,
                status: 'Pending'
            });
            this.saveState();
            return { return: BigInt(id) };
        },
        respondToReferral: async (args: any) => {
            console.log('Mock: respondToReferral', args.args);
            const ref = this.localState.referrals.find((r: any) => r.id === Number(args.args.referralId));
            if (ref) {
                ref.status = args.args.accept ? 'Accepted' : 'Rejected';
                this.saveState();
            }
            return { return: undefined };
        }
    }
}
