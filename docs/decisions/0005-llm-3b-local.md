# 0005 — LLM 3B local, un appel par semaine

- **Statut** : acceptée
- **Date** : 2026-10

## Contexte

Un NAS d'entrée de gamme a peu de RAM (6 Go par exemple) et un CPU sans AVX/AVX2. Les « 3–6 tokens/s » annoncés sont optimistes, et
l'évaluation du prompt (un plan de 16 semaines en JSON) est lente.

## Décision

- Modèle 3B quantifié Q4 (Qwen 2.5 3B ou Llama 3.2 3B) via Ollama, ~2 Go de RAM, déchargé après inactivité.
  Pas de 7B avec si peu de RAM.
- Un appel par semaine de plan, avec un JSON compact, en tâche de fond, timeout de 10 min.
- API compatible OpenAI (`COACH_LLM_BASE_URL`) : si l'image `ollama/ollama` ne tourne pas sans AVX, basculer sur
  un `llama.cpp server` compilé sans AVX sans changer le code.

## Conséquences

- La rédaction d'un plan prend des minutes : affichage de la progression côté front.
