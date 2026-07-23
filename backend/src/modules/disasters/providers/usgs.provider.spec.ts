import { of } from 'rxjs';
import { DisasterType } from '../../../common/enums/disaster-type.enum';
import { RiskLevel } from '../../../common/enums/risk-level.enum';
import { UsgsProvider } from './usgs.provider';

describe('UsgsProvider', () => {
  const feature = {
    id: 'us7000abcd',
    properties: {
      mag: 6.8,
      place: '120km SE of Tokyo, Japan',
      time: 1700000000000,
      updated: 1700000001000,
      url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000abcd',
      title: 'M 6.8 - 120km SE of Tokyo, Japan',
      tsunami: 1,
      alert: 'orange' as const,
      status: 'reviewed',
      type: 'earthquake',
    },
    geometry: { type: 'Point' as const, coordinates: [141.5, 34.9, 35] as [number, number, number] },
  };

  function makeProvider(response: unknown) {
    const http = { get: jest.fn().mockReturnValue(of({ data: response })) };
    return new UsgsProvider(http as never);
  }

  it('normalizes an earthquake feature and derives risk level from the PAGER alert', async () => {
    const provider = makeProvider({ features: [feature] });
    const events = await provider.fetchEvents();

    const quake = events.find((e) => e.type === DisasterType.EARTHQUAKE)!;
    expect(quake.externalId).toBe('us7000abcd');
    expect(quake.magnitude).toBe(6.8);
    expect(quake.riskLevel).toBe(RiskLevel.ORANGE);
    expect(quake.lat).toBe(34.9);
    expect(quake.lng).toBe(141.5);
  });

  it('emits a derived tsunami event when USGS flags tsunami potential', async () => {
    const provider = makeProvider({ features: [feature] });
    const events = await provider.fetchEvents();

    const tsunami = events.find((e) => e.type === DisasterType.TSUNAMI);
    expect(tsunami).toBeDefined();
    expect(tsunami!.riskLevel).toBe(RiskLevel.RED);
    expect(tsunami!.externalId).toBe('us7000abcd-tsunami');
  });

  it('returns an empty array (not a throw) when the upstream feed fails', async () => {
    const http = {
      get: jest.fn().mockImplementation(() => {
        throw new Error('network error');
      }),
    };
    const provider = new UsgsProvider(http as never);
    await expect(provider.fetchEvents()).resolves.toEqual([]);
  });
});
