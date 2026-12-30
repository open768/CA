# Interesting CA patterns

## What counts as interesting

An interesting run has rich moving patterns that interact. Structures may collide, merge, split, change direction, or change one another. One striking run is enough; the behavior need not recur from multiple starting states. Similarity to previously seen rules is not a reason to reject a pattern.

Less interesting runs tend to settle, repeat without meaningful interaction, or look like undifferentiated noise.

## Ways to find candidates

- **Track structures through time.** Identify connected shapes in each generation, then track their position and form. Flag runs with multiple persistent moving structures and events such as collisions, merging, splitting, or changes after contact.
- **Use features to screen simulations.** Combine motion and interaction measures with persistence and visual complexity. Avoid using entropy alone: random noise can score highly without containing coherent structures.
- **Learn from visual judgments.** Save examples you consider compelling or uninteresting, then train a simple ranking or classification model on simulation features or space-time images. Treat its output as a shortlist for your review, not a definition of interestingness.
- **Cluster behavior for exploration.** Group simulations by their measured or image-based behavior to make families and unusual cases easier to browse. Do not discard familiar-looking results: novelty is not part of your criterion.

These are candidate methods, not validated detectors for this project's CA. Research has used compression-based clustering to find unusual elementary-CA behavior, and information-theoretic measures to identify complex dynamics and gliders. A Berkeley report used machine learning to search specifically for spaceships in one restricted 2D CA family; that target-specific result does not establish a general detector for rich interactions.

## Research

- [Using compression to find interesting one-dimensional cellular automata](https://link.springer.com/article/10.1007/s40747-019-00121-7)
- [Classifying cellular automata automatically: Finding gliders, filtering, and relating space-time patterns, attractor basins, and the Z parameter](https://onlinelibrary.wiley.com/doi/10.1002/%28SICI%291099-0526%28199901/02%294%3A3%3C47%3A%3AAID-CPLX9%3E3.0.CO%3B2-V)
- [Automatic Detection of Interesting Cellular Automata](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2021/EECS-2021-150.html)
