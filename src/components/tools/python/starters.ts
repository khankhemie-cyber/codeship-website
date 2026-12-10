/**
 * Python starters for Engineers (curriculum v1.2, games map section 4.7 and
 * 4.8): checker.py for Semester 1 and sorter.py for Semester 2. One starter
 * per class that uses the Python tool. Each runs as it stands (the job is left
 * to write), says what the Core job is, and keeps the Level up and Boss notes
 * as comments. Every password, reading and label is made up; never type a
 * real password.
 */

export type PyStarter = { id: string; semester: "S1" | "S2"; classNo: number; file: string; title: string; code: string };

const s = (id: string, semester: "S1" | "S2", classNo: number, file: string, title: string, code: string): PyStarter => ({ id, semester, classNo, file, title, code: code.replace(/^\n/, "") });

export const PY_STARTERS: PyStarter[] = [
  // ------------------------------------------------------------------ S1 · checker.py
  s("s1-c1", "S1", 1, "checker.py", "Class 1 · Functions that judge", `
# checker.py · Semester 1, Class 1: functions that judge
# Made-up passwords only. Never type a real one.

def length(pw):
    # CORE: return how many characters pw has (use len)
    return 0

# Predict each answer on your page first, then press Run.
print(length("sunflower"))
print(length("cat"))
print(length("purple-elephant-sings"))

# LEVEL UP: write strength(pw). It returns "short" under 12 characters, "long" from 12.
# BOSS: write count_digits(pw) with a for loop and isdigit().
`),
  s("s1-c4", "S1", 4, "checker.py", "Class 4 · Strength meter", `
# checker.py · Semester 1, Class 4: strength meter
tests = ["cat", "sunflower1", "purple-elephant-sings-2024"]

def check_strength(pw):
    # CORE: return "weak", "ok" or "strong" (use length and the rules from class)
    return "weak"

for pw in tests:
    print(pw, check_strength(pw))

# LEVEL UP: code space. pool_size(pw) counts the kinds of characters used
#   (26 lower, 26 upper, 10 digits, 10 symbols), then print pool ** len(pw).
# BOSS: has_pattern(pw) is True for a word from a short word list, or a year
#   plus a symbol at the end, like "cat2024!".
`),
  s("s1-c5", "S1", 5, "checker.py", "Class 5 · Hash vault", `
# checker.py · Semester 1, Class 5: hash vault (a toy hash, not real security)

def toy_hash(n):
    # CORE: scramble the number n so you cannot get it back easily.
    # For example: (n * 7 + 3) % 100
    return n

stored = toy_hash(42)   # the vault keeps only the hash

def open_vault(attempt):
    return toy_hash(attempt) == stored

print(open_vault(42))
print(open_vault(41))

# LEVEL UP: collision hunt. Change toy_hash to n % 10, then find two different
#   numbers that open the vault. Say why that is a weak hash.
# BOSS: use hashlib.sha256 on a short word, then change one letter and compare.
#   import hashlib
#   hashlib.sha256("cat".encode()).hexdigest()
#   Add a salt (extra letters) before hashing.
`),
  s("s1-c6", "S1", 6, "checker.py", "Class 6 · Red team, blue team", `
# checker.py · Semester 1, Class 6: red team, blue team
# A made-up 3-digit vault. How long does it take to try every code?

secret = "314"
seconds_per_try = 2

def worst_case_seconds(digits):
    # CORE: the number of codes is 10 ** digits. Return codes * seconds_per_try.
    return 0

for d in [2, 3, 4]:
    print(d, "digits:", worst_case_seconds(d), "seconds")

# LEVEL UP: brute force. Loop over every code from "000" up, count the tries,
#   and print how many it took to find secret.
# BOSS: a ranked guess list (popular codes first: "123", "111", "000").
#   Try the list first, then the rest. Compare the tries with the random order.
`),
  s("s1-c7", "S1", 7, "checker.py", "Class 7 · Lockout and attack logs", `
# checker.py · Semester 1, Class 7: lockout and attack logs
# Each log line is (seconds, result). All made up.
log = [(1, "fail"), (4, "fail"), (9, "ok"), (12, "fail"), (13, "fail"), (15, "fail")]

def count_fails(entries):
    # CORE: return how many entries have the result "fail"
    return 0

print(count_fails(log))

# LEVEL UP: longest_streak(entries) returns the longest run of "fail" in a row.
# BOSS: alarm(entries) is True when 5 fails happen within 60 seconds.
#   Then make a table where the lockout doubles: 1, 2, 4, 8 seconds.
`),
  s("s1-c8", "S1", 8, "checker.py", "Class 8 · Finish and present", `
# checker.py · Semester 1, Class 8: finish the checker
# CORE checklist: tiers, a pattern check, and a sentence that explains the answer.

def check(pw):
    # Return a tier: "weak", "ok" or "strong"
    return "weak"

def explain(pw):
    # Return one sentence that says why (length, kinds of characters, pattern)
    return ""

for pw in ["cat", "blue-moon-2024", "tiger-lamp-orbit-seven"]:
    print(pw, check(pw), explain(pw))

# LEVEL UP: suggest() makes a passphrase of 4 words from a word list and
#   prints the code space with the safety maths.
# BOSS: a sha256 account. Store only the hash. Never print the password.
`),

  // ------------------------------------------------------------------ S2 · sorter.py
  s("s2-c1", "S2", 1, "sorter.py", "Class 1 · Teach a machine", `
# sorter.py · Semester 2, Class 1: teach a machine
# Ten labelled fruits. Made-up data.
fruits = [
    ("apple", "red"), ("cherry", "red"), ("banana", "yellow"), ("lemon", "yellow"),
    ("lime", "green"), ("pear", "green"), ("plum", "purple"), ("apple", "red"),
    ("banana", "yellow"), ("kiwi", "green"),
]

# CORE: print each label
for name, label in fruits:
    pass

# LEVEL UP: count the labels in a dictionary: counts[label] += 1
counts = {}

# BOSS: plan an 80 and 20 split of these 10 items (train and test).
#   Which class has too few items?
`),
  s("s2-c2", "S2", 2, "sorter.py", "Class 2 · Readings are data", `
# sorter.py · Semester 2, Class 2: readings are data
# Each reading is (r, g, b, label). Made-up numbers.
readings = [
    (200, 40, 30, "red"), (210, 50, 40, "red"), (190, 30, 35, "red"),
    (30, 40, 210, "blue"), (40, 50, 190, "blue"), (35, 45, 200, "blue"),
]

# CORE: store one new reading in the list, then print the list length
readings.append((205, 45, 38, "red"))
print(len(readings))

# LEVEL UP: average r, g and b for each label with a loop.
# BOSS: find the range (smallest to largest r) for each label. Do any overlap?
`),
  s("s2-c3", "S2", 3, "sorter.py", "Class 3 · Nearest average", `
# sorter.py · Semester 2, Class 3: nearest average
# Made-up class averages.
averages = {"red": (200, 40, 35), "blue": (35, 45, 200)}

def distance(a, b):
    # CORE: add up the three differences, ignoring the sign (abs)
    return 0

def classify(reading):
    # CORE: return the label whose average is closest to reading
    return "red"

print(classify((195, 50, 40)))
print(classify((40, 40, 180)))

# LEVEL UP: use distance() to classify 4 new readings and print each label.
# BOSS: add a fifth class "green" to averages. classify() must not change.
`),
  s("s2-c4", "S2", 4, "sorter.py", "Class 4 · Test and measure", `
# sorter.py · Semester 2, Class 4: test and measure
# 10 unseen cards: (true label, label the classifier gave). Made up.
results = [
    ("red", "red"), ("red", "red"), ("red", "blue"), ("blue", "blue"), ("blue", "blue"),
    ("blue", "red"), ("red", "red"), ("blue", "blue"), ("red", "red"), ("blue", "blue"),
]

def accuracy(rows):
    # CORE: return the share of rows where true == given (a number from 0 to 1)
    return 0

print(accuracy(results))

# LEVEL UP: confusion table: a dictionary that counts each (true, given) pair.
# BOSS: accuracy for each class on its own. Then compare 3 samples with 10:
#   change limit to 3 and see what changes.
limit = 10
`),
  s("s2-c5", "S2", 5, "sorter.py", "Class 5 · Confidence and the arm", `
# sorter.py · Semester 2, Class 5: confidence and the arm
# Distances from one new item to each class average. Made up.
gaps = {"red": 12, "blue": 95, "green": 14}

def pick(gaps):
    # CORE: return the label with the smallest distance
    return "red"

print(pick(gaps))

# LEVEL UP: confidence gap = second smallest minus smallest. If the gap is
#   small, return "CHECK" instead of a label (the Check bin).
# BOSS: tune the cutoff for "small" from 10 cards (given table). Which cutoff
#   sends the fewest correct cards to the Check bin?
cutoff = 5
`),
  s("s2-c6", "S2", 6, "sorter.py", "Class 6 · Lights change", `
# sorter.py · Semester 2, Class 6: lights change
# The same blue item, read in bright light and in dim light. Made up.
bright = (30, 40, 210)
dim = (10, 15, 80)
averages = {"red": (200, 40, 35), "blue": (35, 45, 200)}

def nearest(reading):
    best, best_d = None, 10 ** 9
    for label, avg in averages.items():
        d = sum(abs(a - b) for a, b in zip(reading, avg))
        if d < best_d:
            best, best_d = label, d
    return best

print("bright:", nearest(bright))
print("dim:", nearest(dim))   # CORE: write your fair-test plan, then see what happens

# LEVEL UP: add dim samples to averages (retrain) and test again.
# BOSS: normalise: divide each reading by r + g + b before comparing.
`),
  s("s2-c7", "S2", 7, "sorter.py", "Class 7 · Rebalance and fairness", `
# sorter.py · Semester 2, Class 7: rebalance and fairness
# An unbalanced training list: 10 apples, 2 pears, 10 plums, 10 limes. Made up.
train = ["apple"] * 10 + ["pear"] * 2 + ["plum"] * 10 + ["lime"] * 10

counts = {}
for label in train:
    counts[label] = counts.get(label, 0) + 1
print(counts)

# CORE: per-class accuracy, and the lazy baseline (always guess the most common).
# LEVEL UP: rebalance the list, then make a before and after table.
# BOSS: a weighted score: give the small class a bigger weight. Say the trade-off.
`),
  s("s2-c8", "S2", 8, "sorter.py", "Class 8 · Finish and present", `
# sorter.py · Semester 2, Class 8: finish the report
# CORE: classify 10 fresh cards (made-up readings), send unsure ones to the CHECK bin, print a report.
fresh = [(190, 45, 40), (205, 50, 30), (40, 50, 190), (120, 110, 100), (35, 40, 215),
         (210, 35, 45), (30, 45, 205), (100, 100, 105), (195, 40, 38), (45, 55, 195)]

def sort_card(reading):
    # Return "red", "blue" or "CHECK"
    return "CHECK"

for card in fresh:
    print(card, sort_card(card))

# LEVEL UP: a model card: per-class accuracy, and what the model gets wrong.
# BOSS: name one bias risk, fix it, and show the numbers before and after.
`),
];
