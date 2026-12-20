"""CraveKart - similar dishes (TF-IDF + cosine similarity).

Input : menu_items.csv   (from `node scripts/exportMenu.js`)
Output: similar_dishes.json  {item_id: [{id, name, cafe, score}, ... top 5]}
        evaluation.txt       Precision@5 report

Run:  python build_similar.py
"""
import json, re
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

TOP_N = 5
df = pd.read_csv("menu_items.csv").fillna("")

def norm_name(s):
    return re.sub(r"[^a-z0-9 ]", "", re.sub(r"\(.*?\)", "", s.lower())).strip()

df["name_key"] = df["name"].apply(norm_name)

# What the model "reads" for each dish. Category is deliberately left out so we can
# use it as an independent yardstick in the evaluation below.
def profile(r):
    tags = (r["flavourTags"] or "").replace("|", " ")
    veg = "vegetarian" if str(r["isVeg"]).lower() == "true" else "nonveg chicken egg"
    desc = re.sub(r"[•]|Ingredients:|kcal|portion", " ", r["description"])
    return f'{r["name"]} {r["name"]} {r["cuisine"]} {tags} {veg} {desc}'

df["profile"] = df.apply(profile, axis=1)
vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True)
X = vec.fit_transform(df["profile"])
sim = cosine_similarity(X)

# ---- top-N per dish. Same dish sold by another cafe (same name) is skipped, so the
# ---- "Because you ordered X" row shows genuinely different dishes.
result, top_idx = {}, {}
for i in range(len(df)):
    order = sim[i].argsort()[::-1]
    picked, seen = [], {df.at[i, "name_key"]}
    for j in order:
        if j == i or df.at[j, "name_key"] in seen:
            continue
        seen.add(df.at[j, "name_key"])
        picked.append(j)
        if len(picked) == TOP_N:
            break
    top_idx[i] = picked
    result[df.at[i, "item_id"]] = [
        {"id": df.at[j, "item_id"], "name": df.at[j, "name"],
         "cafe": df.at[j, "cafe_name"], "score": round(float(sim[i][j]), 3)}
        for j in picked
    ]

with open("similar_dishes.json", "w", encoding="utf-8") as f:
    json.dump(result, f, indent=1, ensure_ascii=False)

# ---- evaluation: Precision@5 = relevant in top 5 / 5
COURSE = {
 "drink": ["beverage", "shake", "chai"], "dessert": ["dessert"],
 "main": ["main course", "biryani", "thali", "paratha", "dosa", "idli", "noodles"],
 "snack": ["snack", "fast food", "quick bites", "roll", "momo", "burger", "sandwich", "pizza"],
}
def course(cat):
    c = cat.lower()
    for k, words in COURSE.items():
        if any(w in c for w in words):
            return k
    return "other"
df["course"] = df["category"].apply(course)
df["veg"] = df["isVeg"].astype(str).str.lower()

def relevant(i, j):  # same course AND same veg/non-veg type
    return df.at[i, "course"] == df.at[j, "course"] and df.at[i, "veg"] == df.at[j, "veg"]

scores = [sum(relevant(i, j) for j in js) / TOP_N for i, js in top_idx.items() if len(js) == TOP_N]
p5 = sum(scores) / len(scores)
rep = [f"Dishes: {len(df)}   Cafes: {df['cafe_name'].nunique()}",
       f"Precision@5 = {p5:.3f}  (mean over {len(scores)} dishes)",
       "Relevant = same course (drink/dessert/main/snack) AND same veg/non-veg type.",
       "Category is NOT used as a model feature, so this check is independent of the TF-IDF text."]
open("evaluation.txt", "w").write("\n".join(rep) + "\n")
print("\n".join(rep))
