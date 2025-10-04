import random
import math

# Paytable matching the JS game
paytable = [
    {"name": "bronze", "type": "additive", "value": 1.5, "prob": 0.2},
    {"name": "silver", "type": "additive", "value": 2, "prob": 0.1},
    {"name": "gold", "type": "additive", "value": 5, "prob": 0.02},
    {"name": "x2", "type": "multiplier", "value": 2, "prob": 0.8},
    {"name": "x10", "type": "multiplier", "value": 10, "prob": 0.164},
    {"name": "x15", "type": "multiplier", "value": 15, "prob": 0.03},
    {"name": "x40", "type": "multiplier", "value": 40, "prob": 0.005},
    {"name": "x100", "type": "multiplier", "value": 100, "prob": 0.001},
    {"name": "bomb", "type": "bomb", "value": 0.5, "prob": 0.1},
    {"name": "empty", "type": "empty", "value": 0, "prob": 0.52},
]

# Helper: pick chest from weighted table
def pick_random_chest():
    rand = random.random()
    cumulative = 0
    for chest in paytable:
        cumulative += chest["prob"]
        if rand < cumulative:
            return chest
    return paytable[-1]  # fallback to empty

# Generate one round outcome
def generate_outcome(bet=10, chests_per_round=3):
    additives = []
    multipliers = []
    bombs = 0

    for _ in range(chests_per_round):
        chest = pick_random_chest()
        if chest["type"] == "additive":
            additives.append(chest["value"])
        elif chest["type"] == "multiplier":
            multipliers.append(chest["value"])
        elif chest["type"] == "bomb":
            bombs += 1

    base = sum(additives)
    multi = math.prod(multipliers) if multipliers else 1
    payout = base * multi * (0.5 ** bombs)

    return {
        "payout": payout * bet,
        "additives": additives,
        "multipliers": multipliers,
        "bombs": bombs,
        "chests": [pick_random_chest() for _ in range(chests_per_round)]  # for compatibility
    }

# RTP Simulation
def simulate_rtp(num_rounds=100000, bet=10, chests_per_round=3, print_samples=5):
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
        sum((r["payout"] - avg_return) ** 2 for r in sample_rounds) / len(sample_rounds)
    ) if sample_rounds else 0
    max_win = max((r["payout"] for r in sample_rounds), default=0)

    print(f"Sample rounds (first {print_samples}):")
    for r in sample_rounds:
        print(f"  Payout: {r['payout']:.2f}, Additives: {r['additives']}, Multipliers: {r['multipliers']}, Bombs: {r['bombs']}")
    print(f"Simulated {num_rounds} rounds -> RTP: {rtp * 100:.2f}%")

    return {
        "simulated_rounds": num_rounds,
        "avg_return": avg_return,
        "rtp": rtp,
        "stdev": stdev,
        "max_win": max_win,
    }

# Example
if __name__ == "__main__":
    results = simulate_rtp(10000, 10, 3, 5)
    print("Overall results:", results)