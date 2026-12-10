// Snack Detective reference solutions (test-only: never imported by the app).
export const SNACK_SOLUTIONS = {
  "first-clue": `function label(snack) {
  if (snack.sugar > 10) {
    return "treat";
  }
  return "snack";
}`,
  "fruit-or-not": `function pack(snack) {
  if (snack.fruit) {
    return "fuel";
  } else {
    return "check";
  }
}`,
  "traffic-light": `function light(snack) {
  if (snack.sugar < 5) {
    return "green";
  } else if (snack.sugar <= 12) {
    return "yellow";
  } else {
    return "red";
  }
}`,
  "power-snack": `function power(snack) {
  if (snack.fiber >= 3 && snack.sugar < 8) {
    return "power";
  }
  return "regular";
}`,
  "fresh-finds": `function fresh(snack) {
  if (snack.fruit || snack.veggie) {
    return "fresh";
  }
  return "packaged";
}`,
  "snack-points": `function points(snack) {
  let score = 0;
  if (snack.protein >= 5) {
    score = score + 2;
  }
  if (snack.fiber >= 3) {
    score = score + 2;
  }
  if (snack.sugar > 10) {
    score = score - 1;
  }
  return score;
}`,
  "helper-function": `function isSugary(snack) {
  return snack.sugar > 10;
}

function label(snack) {
  if (isSugary(snack)) {
    return "sometimes";
  }
  return "anytime";
}`,
  "order-matters": `function light(snack) {
  if (snack.sugar > 15) {
    return "red";
  } else if (snack.sugar > 5) {
    return "yellow";
  } else {
    return "green";
  }
}`,
  "allergy-alert": `function canPack(snack, crew) {
  if (crew === "Pip") {
    if (snack.nuts) {
      return "not for Pip";
    }
  }
  return "pack it";
}`,
  "crew-menu": `function report(snack) {
  let points = 0;
  if (snack.protein >= 5) {
    points = points + 2;
  }
  if (snack.fiber >= 3) {
    points = points + 2;
  }
  if (snack.sugar > 10) {
    points = points - 2;
  }
  if (points >= 4) {
    return "power pack";
  } else if (points >= 2) {
    return "good";
  } else {
    return "treat";
  }
}`,
  "per-serving": `function servingTotal(per, servings) {
  return per * servings;
}`,
  "bracket-trap": `function groupTotal(packs, loose, per) {
  return (packs + loose) * per;
}`,
  "typed-input": `function orderTotal(typed, per) {
  return Number(typed) * per;
}`,
  "fair-shares": `function eachShare(snacks, friends) {
  return Math.floor(snacks / friends);
}

function leftover(snacks, friends) {
  return snacks % friends;
}`,
  "average-score": `function average(a, b, c) {
  return Math.round((a + b + c) / 3 * 100) / 100;
}`,
  "delivery-time": `function deliveryTime(distance, speed) {
  return distance / speed;
}`,
  "how-far-off": `function error(measured, predicted) {
  return measured - predicted;
}

function averageError(e1, e2, e3) {
  return (e1 + e2 + e3) / 3;
}`,
};
