import random
import math

# --- Additive chests (value, probability) ---
additive_chests = [
    {"name": "bronze", "value": 1, "prob": 0.15},
    {"name": "silver", "value": 3, "prob": 0.04},
    {"name": "gold", "value": 10, "prob": 0.007},
    {"name": "diamond", "value": 25, "prob": 0.0025},
    {"name": "glowing", "value": 100, "prob": 0.0001},
]
prob_nothing = 0.8

# --- Multiplier chests ---
multiplier_chests = [
    {"name": "x2", "value": 2, "prob": 0.8},
    {"name": "x10", "value": 10, "prob": 0.164},
    {"name": "x15", "value": 15, "prob": 0.03},
    {"name": "x40", "value": 40, "prob": 0.005},
    {"name": "x100", "value": 100, "prob": 0.001},
]
prob_multiplier_trigger = 0.5

# --- Bomb mechanics ---
bomb_probs = [0.9, 0.7, 0.5]  # thresholds for 1, 2, 3 bombs

# --- Helper: pick chest from weighted table ---
def pick_from_table(table):
    rand = random.random()
    cumulative = 0
    for chest in table:
        cumulative += chest["prob"]
        if rand < cumulative:
            return chest
    return None

# --- Generate one round outcome ---
def generate_outcome(bet=1, chests_per_round=3):
    total_additive = 0
    chest_results = []

    # --- Roll additive chests ---
    for _ in range(chests_per_round):
        roll = random.random()
        cumulative = 0
        hit = False
        for chest in additive_chests:
            cumulative += chest["prob"]
            if roll < cumulative:
                total_additive += chest["value"]
                chest_results.append(chest)
                hit = True
                break
        if not hit and roll > 1 - prob_nothing:
            chest_results.append({"name": "empty", "value": 0, "type": "empty"})

    # --- Roll multiplier ---
    multiplier = 1
    if total_additive > 0 and random.random() < prob_multiplier_trigger:
        picked = pick_from_table(multiplier_chests)
        if picked:
            multiplier = picked["value"]
            total_additive *= multiplier
            chest_results.append(picked)

    # --- Roll bombs ---
    bombs = 0
    rand_bomb = random.random()
    if rand_bomb < bomb_probs[2]:
        bombs = 3
    elif rand_bomb < bomb_probs[1]:
        bombs = 2
    elif rand_bomb < bomb_probs[0]:
        bombs = 1

    if bombs > 0:
      total_additive /= 2 ** bombs
      for _ in range(bombs):
        chest_results.append({"name": "bomb", "value": 0, "type": "bomb"})

    payout = total_additive * bet
    return {"payout": payout, "chests": chest_results, "total_additive": total_additive}

# --- RTP Simulation ---
def simulate_rtp(num_rounds=1000000, bet=1, chests_per_round=3, print_samples=5):
    total_return = 0
    sample_rounds = []

    for i in range(num_rounds):
        outcome = generate_outcome(bet, chests_per_round)
        total_return += outcome["payout"]
        if len(sample_rounds) < print_samples:
            sample_rounds.append(outcome)

    avg_return = total_return / num_rounds
    rtp = avg_return / bet
    stdev = math.sqrt(
        sum((r["payout"] - avg_return) ** 2 for r in sample_rounds) / num_rounds
    )
    max_win = max(r["payout"] for r in sample_rounds)

    print(f"Sample rounds (first {print_samples}):", sample_rounds)
    print(f"Simulated {num_rounds} rounds -> RTP: {rtp * 100:.2f}%")

    return {
        "simulated_rounds": num_rounds,
        "avg_return": avg_return,
        "rtp": rtp,
        "stdev": stdev,
        "max_win": max_win,
    }

# --- Example ---
if __name__ == "__main__":
    results = simulate_rtp(10000, 1, 3, 5)
    print("Overall results:", results)