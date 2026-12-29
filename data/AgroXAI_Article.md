# AgroXAI: Explainable AI-Driven Crop Recommendation System for Agriculture 4.0

| | |
|---|---|
| **Authors** | Özlem Turgut (Pamukkale University), İbrahim Kök (Ankara University), Suat Özdemir (Hacettepe University) |
| **Venue** | IEEE International Conference on Big Data (IEEE BigData 2024) |
| **Preprint** | arXiv:2412.16196v1 [cs.LG], 16 Dec 2024 |
| **License** | CC BY 4.0 |
| **Keywords** | Explainable Artificial Intelligence (XAI), Agriculture 4.0, Internet of Things, edge computing, crop recommendation |

---

## Abstract

Today, crop diversification in agriculture is a critical issue to meet the increasing demand for food and to improve food safety and quality. This issue is considered to be the most important challenge for the next generation of agriculture due to diminishing natural resources, limited arable land and unpredictable climatic conditions caused by climate change. In this paper, we employ emerging technologies such as the Internet of Things (IoT), machine learning (ML) and explainable artificial intelligence (XAI) to improve operational efficiency and productivity in the agricultural sector. Specifically, we propose an edge computing-based explainable crop recommendation system, **AgroXAI**, which suggests suitable crops for a region based on weather and soil conditions. In this system, we provide local and global explanations of ML model decisions with methods such as ELI5, LIME, SHAP, which we integrate into ML models. More importantly, we provide regional alternative crop recommendations with the Counterfactual explainability method. In this way, we envision that our proposed AgroXAI system will be a platform that provides regional crop diversity in the next generation agriculture.

---

## 1. Introduction

Global climate change, population growth, agricultural land depletion and biodiversity loss pose serious environmental, social and economic threats. Under these changing conditions, industrial growth and production methods based on sustainable agricultural principles are needed to meet the increasing demand for food and improve food security and quality. Crop diversification — adding a new crop or a different variety to a field — stands out as a critical issue for resilient agriculture.

**Agriculture 4.0** moves agricultural decision support toward connected, edge-deployed, data-driven systems. Complex deep-learning and image-processing pipelines are expensive for edge devices and opaque to farmers; transparent, fast **tabular supervised learning** over soil and weather measurements gives near-instant, locally deployable recommendations that can be explained to the end user.

---

## 2. An Edge Computing-Based Explainable Crop Recommendation System (AgroXAI)

### 2.1 System Model

Soil and weather parameters collected from IoT sensors in a region are sent to an edge computing node. Machine learning models on the edge node classify the conditions into the most suitable crop. The decision is then passed through XAI modules (global and local explanations and counterfactual alternatives) so that the farmer receives not only a crop recommendation but also **why** it was recommended and **which alternative crops** are viable locally.

### 2.2 Machine Learning Models

The paper trains and compares six classifiers:

| Model | Abbreviation | Best parameters (Table I of the paper) |
|---|---|---|
| K-Nearest Neighbors | KNN | n_neighbors = 11, metric = cityblock |
| Random Forest | RF | max_depth = 9, n_estimators = 89, criterion = entropy |
| Decision Tree | DT | max_depth = 131, criterion = gini, splitter = best, min_samples_split = 4 |
| Support Vector Machine | SVM | kernel = linear, C = 0.01 |
| LightGBM | LGBM | num_leaves = 5, learning_rate = 0.1, n_estimators = 43 |
| Multilayer Perceptron | MLP | activation = relu, learning_rate = constant, solver = adam, alpha = 0.5, hidden_layer_sizes = (10, 30, 50, 25) |

### 2.3 Explainable AI Methods

| Method | Type | Purpose in AgroXAI |
|---|---|---|
| **ELI5** | Global + local | Reveals which features dominate the decision (e.g., Potassium, Phosphorus, Humidity for a papaya prediction). |
| **SHAP** (SHapley Additive exPlanations) | Global + local | Game-theoretic attribution of each input feature to a prediction; shows positive/negative contributions. |
| **LIME** (Local Interpretable Model-agnostic Explanations) | Local | Fits a simple surrogate around a single prediction and returns rule-like conditions (e.g., "Rainfall > 121.91"). |
| **Counterfactual** | Local alternatives | Finds minimal changes to input features that would make another crop viable — directly supporting crop diversification. |

---

## 3. Experimental Results and Evaluation

### 3.1 Dataset Information

The Kaggle crop recommendation dataset contains **2,200 rows** and **7 input features** with **22 crop classes** (100 samples per crop):

| Feature | Description |
|---|---|
| N (Nitrogen) | Amount of nitrogen in soil (ratio) |
| P (Phosphorus) | Amount of phosphorus in soil (ratio) |
| K (Potassium) | Amount of potassium in soil (ratio) |
| Temperature | Average temperature (°C) |
| Humidity | Relative humidity (%) |
| pH | pH level of the soil |
| Rainfall | Amount of rainfall (mm) |
| **Target** | Crop type — 22 classes: rice, maize, chickpea, kidneybeans, pigeonpeas, mothbeans, mungbean, blackgram, lentil, pomegranate, banana, mango, grapes, watermelon, muskmelon, apple, orange, papaya, coconut, cotton, jute, coffee |

### 3.2 ML Results (Table III of the paper)

| Model | Precision (%) | Recall (%) | F1-Score (%) | Accuracy (%) |
|---|---|---|---|---|
| KNN | 97.1071 | 96.6667 | 96.6198 | 96.6667 |
| **RF** | **99.3395** | **99.2424** | **99.2312** | **99.2424** |
| DT | 98.5620 | 98.4848 | 98.4742 | 98.4848 |
| SVM | 97.7694 | 97.4242 | 97.4163 | 97.4242 |
| LGBM | 97.7930 | 97.5758 | 97.5527 | 97.5758 |
| MLP | 95.7698 | 95.6061 | 95.5945 | 95.6061 |

All models exceed 95% accuracy; **Random Forest is the best model at 99.24% accuracy**, followed by Decision Tree (98.48%).

### 3.3 XAI Results and Evaluation

* **ELI5 (global/local):** Humidity, rainfall, phosphorus and potassium are decisive features in regional crop production. For a sample instance, RF predicted *papaya* (95.5%) with potassium, phosphorus and humidity as the main drivers; LGBM predicted *papaya* (100%) driven by phosphorus, pH and humidity.
* **LIME:** For a lentil sample, conditions such as Rainfall > 121.91, Potassium > 32 and Nitrogen > 37 pushed the RF prediction toward lentil.
* **SHAP:** Confirms the ranking of feature contributions per prediction.
* **Counterfactual:** For an actual instance predicted as *papaya*, counterfactual analysis showed that with changes in rainfall, nitrogen and humidity the same region could support *banana*, *mango* or *rice* — enabling crop diversification.

### 3.4 Counterfactual examples (Tables IV and V of the paper)

Actual instance: N=44, P=60, K=55, Temperature=34.28 °C, Humidity=90.56 %, pH=6.83, Rainfall=98.54 mm → **Papaya**

Random Forest counterfactuals:
- Banana: N → 117, Humidity → 45.50
- Mango: K → 38, Humidity → 60.18
- Rice: N → 85, Humidity → 85.30, Rainfall → 295.15

LGBM counterfactuals:
- Banana: N → 93, P → 86, pH → 5.92
- Mango: N → 137, Humidity → 45.36
- Rice: Humidity → 29.09, Rainfall → 259.86

---

## 4. Discussion

There is a trade-off between accuracy and interpretability: simpler models are easier to explain, while highly accurate ensembles require post-hoc XAI methods. In AgroXAI, SHAP and ELI5 expose the model's global reasoning, LIME explains individual decisions, and counterfactuals turn explanations into actionable alternatives for crop diversification. The selection of an XAI method therefore depends on balancing model accuracy with the transparency a farmer needs to trust the recommendation.

## 5. Conclusion

AgroXAI combines IoT soil/weather sensing, edge computing, classical machine learning on tabular data and explainable AI (ELI5, LIME, SHAP, Counterfactual) to deliver transparent crop recommendations. The experiments show near-perfect classification on the 22-crop dataset (RF 99.24%) while the XAI layer explains the decision and suggests regionally relevant alternative crops.

## Citation

```bibtex
@article{turgut2024agroxai,
  title={AgroXAI: Explainable AI-Driven Crop Recommendation System for Agriculture 4.0},
  author={Turgut, Özlem and Kök, İbrahim and Özdemir, Suat},
  journal={arXiv preprint arXiv:2412.16196},
  year={2024}
}
```
