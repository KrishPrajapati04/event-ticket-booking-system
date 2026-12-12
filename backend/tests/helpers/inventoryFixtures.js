import { getTestDatabase } from './testDb.js';

export const malformedInventoryCases = [
  ['a string', '5'],
  ['null', null],
  ['a missing field', undefined],
  ['an object', { seats: 5 }],
  ['an array', [5]]
];

export const setInventoryFixture = async (eventId, inventory) => {
  const events = getTestDatabase().collection('events');
  const update = inventory === undefined
    ? { $unset: { seatsAvailable: '' } }
    : { $set: { seatsAvailable: inventory } };

  await events.updateOne({ _id: eventId }, update);
  return events.findOne({ _id: eventId });
};
