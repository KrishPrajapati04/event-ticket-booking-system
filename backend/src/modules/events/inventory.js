export const isSafeInventory = (value) =>
  Number.isSafeInteger(value) && value >= 0;

export const safeInventoryCondition = ({
  minimum = 0,
  maximum = Number.MAX_SAFE_INTEGER
} = {}) => ({
  $expr: {
    $cond: [
      { $isNumber: '$seatsAvailable' },
      {
        $and: [
          { $gte: ['$seatsAvailable', minimum] },
          { $lte: ['$seatsAvailable', maximum] },
          { $eq: ['$seatsAvailable', { $trunc: '$seatsAvailable' }] }
        ]
      },
      false
    ]
  }
});
