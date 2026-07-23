import { DisasterType } from '../../common/enums/disaster-type.enum';

export interface SafetyGuide {
  whatIsHappening: string;
  immediateActions: string[];
  avoidActions: string[];
  firstAid: string[];
}

/**
 * Static, offline-capable safety guidance per hazard type. Sourced from public guidance
 * by USGS, FEMA/Ready.gov, WHO, and Red Cross. Mirrored in the Flutter app
 * (lib/features/disaster_guide/domain/safety_guide_data.dart) so it's usable with no
 * network connection during Emergency Mode; also used to ground the AI assistant's answers.
 */
export const SAFETY_GUIDES: Record<DisasterType, SafetyGuide> = {
  [DisasterType.EARTHQUAKE]: {
    whatIsHappening: 'The ground is shaking due to a sudden release of energy along a fault line.',
    immediateActions: [
      'Drop, Cover, and Hold On: drop to your hands and knees, take cover under sturdy furniture, hold on.',
      'If in bed, stay there and cover your head with a pillow.',
      'If outdoors, move to an open area away from buildings, trees, and power lines.',
      'If driving, pull over away from bridges/overpasses and stay in the vehicle.',
    ],
    avoidActions: [
      'Do not run outside during shaking.',
      'Do not stand in a doorway (a myth - not safer than sturdy cover in modern buildings).',
      'Do not use elevators.',
    ],
    firstAid: [
      'Check yourself and others for injuries before moving anyone with a suspected spinal injury.',
      'Control bleeding with firm, direct pressure using a clean cloth.',
      'Be prepared for aftershocks while giving aid.',
    ],
  },
  [DisasterType.TSUNAMI]: {
    whatIsHappening:
      'A series of large ocean waves, often triggered by an undersea earthquake, is approaching the coast.',
    immediateActions: [
      'Move immediately to high ground or at least 2 miles (3 km) inland.',
      'If you feel strong shaking near the coast, do not wait for an official warning - move inland immediately.',
      'Follow posted evacuation routes.',
    ],
    avoidActions: [
      'Do not go to the shore to watch the wave.',
      'Do not return to the coast until officials confirm it is safe.',
    ],
    firstAid: [
      'Treat drowning/near-drowning victims with rescue breathing if trained.',
      'Watch for hypothermia in survivors pulled from water.',
    ],
  },
  [DisasterType.HURRICANE]: {
    whatIsHappening:
      'A large rotating storm with strong sustained winds and heavy rain is active over warm ocean water.',
    immediateActions: [
      'Follow official evacuation orders immediately if issued.',
      'Board up windows and secure loose outdoor objects.',
      'Stock water, food, medication, and batteries for at least 3 days.',
    ],
    avoidActions: [
      'Do not ignore evacuation orders.',
      'Do not go outside during the calm "eye" of the storm - winds will return suddenly.',
    ],
    firstAid: [
      'Have a first aid kit accessible before the storm arrives.',
      'Avoid contact with floodwater, which can carry electrical or contamination hazards.',
    ],
  },
  [DisasterType.CYCLONE]: {
    whatIsHappening:
      'A tropical cyclone (regional term for hurricane/typhoon) with damaging winds and storm surge is active.',
    immediateActions: [
      'Follow local emergency management evacuation guidance.',
      'Move to a designated cyclone shelter if in a storm-surge zone.',
      'Secure or bring in loose outdoor items.',
    ],
    avoidActions: ['Do not travel unless instructed.', 'Do not shelter in flood-prone low ground.'],
    firstAid: ['Keep an accessible first aid kit.', 'Treat cuts from debris promptly to prevent infection.'],
  },
  [DisasterType.TORNADO]: {
    whatIsHappening: 'A violently rotating column of air extending from a thunderstorm has been detected.',
    immediateActions: [
      'Go to a basement or an interior room on the lowest floor, away from windows.',
      'If outdoors with no shelter, lie flat in a low-lying area and cover your head.',
      'Mobile home residents should move to a sturdier nearby structure.',
    ],
    avoidActions: [
      'Do not try to outrun a tornado in a car in congested areas.',
      'Do not shelter under highway overpasses.',
    ],
    firstAid: [
      'Treat lacerations from flying debris.',
      'Watch for signs of shock and keep injured people warm.',
    ],
  },
  [DisasterType.FLOOD]: {
    whatIsHappening:
      'Water levels are rising rapidly in this area due to heavy rain, storm surge, or dam/levee failure.',
    immediateActions: [
      'Move to higher ground immediately.',
      'Avoid walking or driving through floodwater.',
      'Turn off utilities at the main switches if instructed and it is safe to do so.',
    ],
    avoidActions: [
      '"Turn Around, Don\'t Drown" - just 6 inches of moving water can knock you down; 12 inches can carry away a vehicle.',
      'Do not walk through moving water.',
    ],
    firstAid: [
      'Watch for waterborne contamination in any wounds.',
      'Seek clean water and avoid ingesting floodwater.',
    ],
  },
  [DisasterType.WILDFIRE]: {
    whatIsHappening: 'An uncontrolled fire is burning in vegetation or wildland near this area.',
    immediateActions: [
      'Evacuate immediately if ordered - do not wait to see the fire yourself.',
      'Close all windows and doors; set air conditioning to recirculate.',
      'Wear an N95 mask if smoke is present.',
    ],
    avoidActions: [
      'Do not attempt to defend property against an active wildfire.',
      'Do not drive through smoke with low visibility.',
    ],
    firstAid: [
      'Treat smoke inhalation by moving to fresh air and seeking medical care.',
      'Cool minor burns with clean, cool (not ice) water.',
    ],
  },
  [DisasterType.VOLCANO]: {
    whatIsHappening:
      'A volcano is showing signs of eruption or is actively erupting, which can produce ash, lava, and gas.',
    immediateActions: [
      'Follow evacuation orders from local authorities immediately.',
      'If ashfall occurs, stay indoors, close windows/vents, and wear a mask outdoors.',
      'Avoid river valleys downstream of the volcano (lahars/mudflows).',
    ],
    avoidActions: [
      'Do not approach the volcano to observe it.',
      'Do not drive in heavy ashfall - it reduces visibility and can stall engines.',
    ],
    firstAid: [
      'Rinse ash from eyes and skin with clean water.',
      'Anyone with respiratory conditions should seek medical attention if exposed to ashfall.',
    ],
  },
  [DisasterType.HEAT_WAVE]: {
    whatIsHappening: 'Dangerously high temperatures are expected to persist over multiple days.',
    immediateActions: [
      'Stay in air-conditioned locations as much as possible.',
      'Drink water regularly, even if not thirsty.',
      'Check on elderly neighbors and never leave people or pets in parked vehicles.',
    ],
    avoidActions: [
      'Do not engage in strenuous outdoor activity during peak heat hours.',
      'Avoid alcohol and caffeine, which increase dehydration.',
    ],
    firstAid: [
      'Heat stroke is a medical emergency: call emergency services, move the person to shade, and cool them with water/ice immediately.',
      'For heat exhaustion, move to a cool place, loosen clothing, and sip water.',
    ],
  },
  [DisasterType.COLD_WAVE]: {
    whatIsHappening: 'Dangerously low temperatures and wind chill are expected.',
    immediateActions: [
      'Stay indoors and dress in layers if you must go out.',
      'Keep an emergency kit with blankets in your vehicle.',
      'Protect pipes from freezing and know how to shut off your water main.',
    ],
    avoidActions: [
      'Do not ignore signs of frostbite (numbness, white/greyish skin).',
      'Do not use generators or grills indoors (carbon monoxide risk).',
    ],
    firstAid: [
      'For frostbite, warm the area gradually with body heat or warm (not hot) water - do not rub the skin.',
      'For hypothermia, seek emergency care and gently warm the person with blankets.',
    ],
  },
  [DisasterType.SEVERE_THUNDERSTORM]: {
    whatIsHappening:
      'A thunderstorm capable of producing damaging winds, large hail, or a tornado is active.',
    immediateActions: [
      'Move indoors to a sturdy building immediately.',
      'Unplug sensitive electronics.',
      'Stay away from windows during high winds and hail.',
    ],
    avoidActions: [
      'Do not shelter under isolated trees.',
      'Avoid contact with corded electronics or plumbing during lightning.',
    ],
    firstAid: [
      'Lightning strike victims do not carry an electrical charge - begin CPR immediately if unresponsive and untrained help is not yet present.',
    ],
  },
  [DisasterType.LANDSLIDE]: {
    whatIsHappening:
      'Ground movement (soil, rock, or debris) is occurring or highly likely on unstable slopes, often after heavy rain.',
    immediateActions: [
      'Move away from the path of the slide to stable ground, ideally uphill and to the side.',
      'Listen for unusual sounds (cracking trees, boulders knocking) that may indicate moving debris.',
      'Evacuate if directed, especially if you notice new cracks in the ground or tilting structures.',
    ],
    avoidActions: [
      'Do not return to the area until authorities confirm it is stable.',
      'Do not build a habit of ignoring small early ground-movement signs.',
    ],
    firstAid: [
      'Treat crush injuries and severe bleeding as top priority; do not move anyone with a suspected spinal injury unless in immediate danger.',
    ],
  },
};
