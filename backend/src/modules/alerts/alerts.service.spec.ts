import { Test } from '@nestjs/testing';
import { DisasterType } from '../../common/enums/disaster-type.enum';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import { AlertsService } from './alerts.service';

describe('AlertsService', () => {
  let service: AlertsService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AlertsService,
        { provide: UsersService, useValue: { findAlertCandidates: jest.fn().mockResolvedValue([]) } },
        { provide: NotificationsService, useValue: { queue: jest.fn() } },
      ],
    }).compile();

    service = module.get(AlertsService);
  });

  describe('estimateArrivalMinutes', () => {
    it('returns null for hazard types with no meaningful travel speed', () => {
      expect(service.estimateArrivalMinutes(DisasterType.EARTHQUAKE, 100)).toBeNull();
      expect(service.estimateArrivalMinutes(DisasterType.VOLCANO, 100)).toBeNull();
    });

    it('estimates arrival time proportional to distance for a tsunami', () => {
      const near = service.estimateArrivalMinutes(DisasterType.TSUNAMI, 250);
      const far = service.estimateArrivalMinutes(DisasterType.TSUNAMI, 1000);
      expect(near).not.toBeNull();
      expect(far).toBeGreaterThan(near!);
    });

    it('estimates a slower arrival for a hurricane than a tsunami at the same distance', () => {
      const hurricane = service.estimateArrivalMinutes(DisasterType.HURRICANE, 200)!;
      const tsunami = service.estimateArrivalMinutes(DisasterType.TSUNAMI, 200)!;
      expect(hurricane).toBeGreaterThan(tsunami);
    });
  });
});
