/*
 * Jupyter notebook cell content for the selected algorithm (Persian / English).
 * The same cells are written to data/AgroXAI_Notebook.ipynb by scripts/build_notebook.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AgroNotebook = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FEATURES_LEN = 7;

  function resolveLang(lang) {
    if (lang === 'fa' || lang === 'en') return lang;
    try {
      if (typeof window !== 'undefined' && window.AgroI18n && window.AgroI18n.getLang) return window.AgroI18n.getLang();
    } catch (e) { /* ignore */ }
    return 'fa';
  }

  function modelTrainCode(key, en) {
    var L = function (fa, enText) { return '# ' + (en ? enText : fa); };
    switch (key) {
      case 'rf':
        return [
          'from sklearn.ensemble import RandomForestClassifier',
          '',
          L('Bagging: هر درخت روی نمونه‌ی Bootstrap و زیرمجموعه‌ای تصادفی از ویژگی‌ها رشد می‌کند.',
            'Bagging: each tree grows on a bootstrap sample and a random subset of features.'),
          L('پیش‌بینی نهایی = میانگین احتمال برگ‌ها در همه‌ی درختان (کاهش واریانس مدل).',
            'Final prediction = mean of leaf probabilities over all trees (reduces variance).'),
          'model = RandomForestClassifier(',
          '    n_estimators=89,        ' + L('تعداد درختان جنگل', 'number of trees in the forest'),
          '    max_depth=9,            ' + L('عمق بیشینه هر درخت (کنترل بیش‌برازش)', 'maximum depth of each tree (overfitting control)'),
          '    criterion="entropy",    ' + L('معیار بهره اطلاعاتی برای انتخاب برش‌ها', 'information-gain criterion for the splits'),
          '    random_state=42,',
          '    n_jobs=-1,',
          ')',
          'model.fit(X_train, y_train)',
          'predict_proba = model.predict_proba',
          'print(f"Trained {len(model.estimators_)} trees")'
        ].join('\n');
      case 'xgb':
        return [
          'from xgboost import XGBClassifier',
          '',
          L('Gradient Boosting: هر درخت جدید گرادیان منفی log-loss را تقریب می‌زند',
            'Gradient Boosting: each new tree approximates the negative gradient of log-loss'),
          L('(باقیمانده‌ی خطای نمونه‌های قبلی) و با ضریب learning_rate به مدل اضافه می‌شود.',
            '(the residual error of previous trees) and is added with a learning_rate factor.'),
          L('objective="multi:softprob" برای ۲۲ کلاس، احتمال softmax تولید می‌کند.',
            'objective="multi:softprob" produces softmax probabilities for the 22 classes.'),
          'model = XGBClassifier(',
          '    n_estimators=60,',
          '    max_depth=6,',
          '    learning_rate=0.3,',
          '    subsample=0.9,          ' + L('نمونه‌برداری تصادفی برای کاهش واریانس', 'random subsampling to reduce variance'),
          '    colsample_bytree=1.0,',
          '    reg_lambda=1.0,         ' + L('regularization L2 روی وزن برگ‌ها', 'L2 regularization on leaf weights'),
          '    tree_method="hist",',
          '    eval_metric="mlogloss",',
          '    random_state=42,',
          '    n_jobs=-1,',
          ')',
          'model.fit(X_train, y_train)',
          'predict_proba = model.predict_proba'
        ].join('\n');
      case 'lgbm':
        return [
          'from lightgbm import LGBMClassifier',
          '',
          L('Histogram-based GBDT با رشد برگ‌محور (leaf-wise) و num_leaves به‌جای عمق:',
            'Histogram-based GBDT with leaf-wise growth and num_leaves instead of depth:'),
          L('هر گره فقط بهترین برگ را می‌شکافد؛ سریع‌تر و کم‌مصرف‌تر روی لبه (edge).',
            'each node splits only the best leaf; faster and lighter on edge devices.'),
          'model = LGBMClassifier(',
          '    n_estimators=60,',
          '    num_leaves=31,',
          '    learning_rate=0.15,',
          '    random_state=42,',
          '    n_jobs=-1,',
          '    verbose=-1,',
          ')',
          'model.fit(X_train, y_train)',
          'predict_proba = model.predict_proba'
        ].join('\n');
      case 'dt':
        return [
          'from sklearn.tree import DecisionTreeClassifier',
          '',
          L('درخت تصمیم با معیار ناخالصی Gini: Gini = 1 - Σ p_k²',
            'Decision tree with Gini impurity: Gini = 1 - Σ p_k²'),
          L('در هر گره، ویژگی و آستانه‌ای انتخاب می‌شود که بیشترین کاهش ناخالصی را بدهد.',
            'At each node the feature and threshold with the largest impurity drop are chosen.'),
          'model = DecisionTreeClassifier(',
          '    criterion="gini",',
          '    splitter="best",',
          '    max_depth=20,',
          '    min_samples_split=4,    ' + L('حداقل نمونه برای شکافتن یک گره', 'minimum samples required to split a node'),
          '    random_state=42,',
          ')',
          'model.fit(X_train, y_train)',
          'predict_proba = model.predict_proba'
        ].join('\n');
      case 'svm':
        return [
          'from sklearn.pipeline import Pipeline',
          'from sklearn.preprocessing import StandardScaler',
          'from sklearn.svm import SVC',
          '',
          L('استانداردسازی اجباری است: کرنل RBF فاصله‌ی اقلیدسی را محاسبه می‌کند.',
            'Scaling is mandatory: the RBF kernel uses Euclidean distances.'),
          L('K(x, x_i) = exp(-gamma · ||x - x_i||²) — مرز تصمیم غیرخطی با حاشیه بیشینه.',
            'K(x, x_i) = exp(-gamma · ||x - x_i||²) — a non-linear maximum-margin boundary.'),
          L('چندکلاسه به‌صورت One-vs-One حل می‌شود (۲۳۱ دسته‌بند دوتایی).',
            'Multi-class is solved one-vs-one (231 binary classifiers).'),
          'model = Pipeline([',
          '    ("scaler", StandardScaler()),',
          '    ("svm", SVC(kernel="rbf", C=10.0, gamma="scale", probability=True, random_state=42)),',
          '])',
          'model.fit(X_train, y_train)',
          'predict_proba = model.predict_proba'
        ].join('\n');
      case 'gnb':
        return [
          'from sklearn.naive_bayes import GaussianNB',
          '',
          L('فرض استقلال شرطی ویژگی‌ها و توزیع نرمال هر ویژگی در هر کلاس:',
            'Conditional independence of features and a Gaussian per feature per class:'),
          L('P(x | c) = Π_f N(x_f ; μ_cf , σ²_cf), سپس argmax_c log P(c) + Σ log P(x_f | c)',
            'P(x | c) = Π_f N(x_f ; μ_cf , σ²_cf), then argmax_c log P(c) + Σ log P(x_f | c)'),
          'model = GaussianNB()',
          'model.fit(X_train, y_train)',
          'predict_proba = model.predict_proba'
        ].join('\n');
      case 'knn':
        return [
          'from sklearn.pipeline import Pipeline',
          'from sklearn.preprocessing import StandardScaler',
          'from sklearn.neighbors import KNeighborsClassifier',
          '',
          L('StandardScaler مقیاس ویژگی‌ها را یکسان می‌کند تا فاصله‌ی اقلیدسی معنادار بماند.',
            'StandardScaler equalises feature scales so Euclidean distance is meaningful.'),
          L('وزن هر همسایه = 1 / distance (همسایه نزدیک‌تر رأی بیشتری دارد).',
            'Each neighbour weighs 1 / distance (closer neighbours have more say).'),
          'model = Pipeline([',
          '    ("scaler", StandardScaler()),',
          '    ("knn", KNeighborsClassifier(n_neighbors=5, weights="distance", metric="euclidean")),',
          '])',
          'model.fit(X_train, y_train)',
          'predict_proba = model.predict_proba'
        ].join('\n');
      case 'mlp':
        return [
          'from sklearn.neural_network import MLPClassifier',
          'from sklearn.pipeline import Pipeline',
          'from sklearn.preprocessing import StandardScaler',
          '',
          L('مدل شبکه‌ی عصبی مقاله: لایه‌های پنهان (10, 30, 50, 25)، فعال‌ساز ReLU، بهینه‌ساز Adam و alpha=0.5.',
            'The paper’s neural-network model: hidden layers (10, 30, 50, 25), ReLU activation, Adam solver, alpha=0.5.'),
          L('خروجی softmax احتمال هر ۲۲ کلاس را می‌دهد.',
            'A softmax output gives the probability of each of the 22 classes.'),
          'model = Pipeline([',
          '    ("scaler", StandardScaler()),',
          '    ("mlp", MLPClassifier(',
          '        hidden_layer_sizes=(10, 30, 50, 25),',
          '        activation="relu",',
          '        solver="adam",',
          '        alpha=0.5,',
          '        learning_rate="constant",',
          '        max_iter=4000,',
          '        random_state=42,',
          '    )),',
          '])',
          'model.fit(X_train, y_train)',
          'predict_proba = model.predict_proba'
        ].join('\n');
      default: // ensemble
        return [
          'from sklearn.ensemble import RandomForestClassifier',
          'from sklearn.tree import DecisionTreeClassifier',
          'from sklearn.svm import SVC',
          'from sklearn.naive_bayes import GaussianNB',
          'from sklearn.neighbors import KNeighborsClassifier',
          'from sklearn.neural_network import MLPClassifier',
          'from sklearn.pipeline import Pipeline',
          'from sklearn.preprocessing import StandardScaler',
          'from xgboost import XGBClassifier',
          'from lightgbm import LGBMClassifier',
          '',
          L('Soft-voting Ensemble: میانگین احتمال‌های شرطی ۸ مدل ناهمگون.',
            'Soft-voting Ensemble: mean of the conditional probabilities of 8 diverse models.'),
          L('خطاهای مدل‌ها تا حد زیادی ناهمبسته‌اند و میانگین‌گیری واریانس را کم می‌کند.',
            'Model errors are largely uncorrelated, so averaging reduces variance.'),
          'members = {',
          '    "rf":   RandomForestClassifier(n_estimators=89, max_depth=9, criterion="entropy", random_state=42, n_jobs=-1),',
          '    "xgb":  XGBClassifier(n_estimators=60, max_depth=6, learning_rate=0.3, subsample=0.9, colsample_bytree=1.0, reg_lambda=1.0, tree_method="hist", eval_metric="mlogloss", random_state=42, n_jobs=-1),',
          '    "lgbm": LGBMClassifier(n_estimators=60, num_leaves=31, learning_rate=0.15, random_state=42, verbose=-1),',
          '    "dt":   DecisionTreeClassifier(criterion="gini", max_depth=20, min_samples_split=4, random_state=42),',
          '    "svm":  Pipeline([("scaler", StandardScaler()), ("svm", SVC(kernel="rbf", C=10.0, probability=True, random_state=42))]),',
          '    "gnb":  GaussianNB(),',
          '    "knn":  Pipeline([("scaler", StandardScaler()), ("knn", KNeighborsClassifier(n_neighbors=5, weights="distance"))]),',
          '    "mlp":  Pipeline([("scaler", StandardScaler()), ("mlp", MLPClassifier(hidden_layer_sizes=(10, 30, 50, 25), activation="relu", solver="adam", alpha=0.5, max_iter=4000, random_state=42))]),',
          '}',
          'for m in members.values():',
          '    m.fit(X_train, y_train)',
          '',
          'def predict_proba(X):',
          '    return np.mean([m.predict_proba(X) for m in members.values()], axis=0)',
          'model = members  # ' + (en ? 'kept for the following cells' : 'برای دسترسی در سلول‌های بعدی')
        ].join('\n');
    }
  }

  var MODEL_NAMES = {
    rf: 'Random Forest', xgb: 'XGBoost', lgbm: 'LightGBM', dt: 'Decision Tree',
    svm: 'SVM', gnb: 'Naive Bayes', knn: 'KNN', mlp: 'MLP', ensemble: 'All Models Ensemble'
  };
  var SHAP_TREE = { rf: true, xgb: true, lgbm: true, dt: true };

  function cell1Code(en) {
    var L = function (fa, enText) { return '# ' + (en ? enText : fa); };
    return [
      '# ══════════════════════════════════════════════════════════════════════════',
      '# Cell 1 — ' + (en ? 'Imports & Dataset Loading' : 'بارگذاری کتابخانه‌ها و دیتاست'),
      '# ══════════════════════════════════════════════════════════════════════════',
      'import numpy as np',
      'import pandas as pd',
      'import matplotlib.pyplot as plt',
      'import seaborn as sns',
      '',
      L('دیتاست Kaggle Crop Recommendation: ۲٬۲۰۰ نمونه × ۷ ویژگی × ۲۲ محصول',
        'Kaggle Crop Recommendation dataset: 2,200 samples × 7 features × 22 crops'),
      'df = pd.read_csv("data/Crop_recommendation.csv")',
      '',
      'FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]',
      'TARGET = "label"',
      'print("Shape  :", df.shape)                 # (2200, 8)',
      'print("Classes:", df[TARGET].nunique())     # 22',
      'df.head()'
    ].join('\n');
  }

  function cell2Code(en, inputs) {
    var L = function (fa, enText) { return '# ' + (en ? enText : fa); };
    var lines = [
      '# ══════════════════════════════════════════════════════════════════════════',
      '# Cell 2 — ' + (en ? 'Label Encoding & 80/20 Stratified Train-Test Split' : 'کدگذاری برچسب و تقسیم ۸۰/۲۰ طبقه‌بندی‌شده'),
      '# ══════════════════════════════════════════════════════════════════════════',
      'from sklearn.model_selection import train_test_split',
      'from sklearn.preprocessing import LabelEncoder',
      '',
      'X = df[FEATURES].to_numpy(dtype=float)',
      'le = LabelEncoder()',
      'y = le.fit_transform(df[TARGET].astype(str))',
      'class_labels = le.classes_                        ' + L('۲۲ نام محصول (حروف الفبا)', 'the 22 crop names (alphabetical)'),
      '',
      L('stratify=y → هر محصول دقیقاً ۱۰۰ نمونه دارد؛ تقسیم ۸۰/۲۰ یعنی',
        'stratify=y → every crop has exactly 100 samples; an 80/20 split means'),
      L('۸۰ نمونه آموزش و ۲۰ نمونه آزمون برای هر یک از ۲۲ کلاس.',
        '80 training and 20 test samples for each of the 22 classes.'),
      'X_train, X_test, y_train, y_test = train_test_split(',
      '    X, y, test_size=0.2, random_state=42, stratify=y',
      ')',
      'print(X_train.shape, X_test.shape)                # (1760, 7) (440, 7)'
    ];
    lines.push('');
    lines.push(L('── مقادیر زمین شما (همان ورودی‌های موتور پیش‌بینی) ─────────────────',
      '── Your field values (same as the Prediction Engine inputs) ─────────────────'));
    if (inputs && inputs.length === FEATURES_LEN) {
      var nums = inputs.map(function (v) { return (Math.round(Number(v) * 100) / 100).toString(); });
      lines.push('user_input = pd.DataFrame([[' + nums.join(', ') + ']], columns=FEATURES)  # N, P, K, temperature, humidity, ph, rainfall');
    } else {
      lines.push('user_input = None  # ' + (en ? 'your values are filled in here automatically once you enter them on the site'
        : 'مقادیر شما پس از وارد کردن در سایت، خودکار اینجا قرار می‌گیرد'));
    }
    return lines.join('\n');
  }

  function cell4Code(en, name) {
    var L = function (fa, enText) { return '# ' + (en ? enText : fa); };
    return [
      '# ══════════════════════════════════════════════════════════════════════════',
      '# Cell 4 — ' + (en ? 'Model Benchmarking & Confusion Matrix' : 'ارزیابی مدل و ماتریس درهم‌ریختگی'),
      '# ══════════════════════════════════════════════════════════════════════════',
      'from sklearn.metrics import (',
      '    accuracy_score, precision_recall_fscore_support,',
      '    confusion_matrix, ConfusionMatrixDisplay,',
      ')',
      '',
      'y_prob = predict_proba(X_test)                    ' + L('(440, 22) احتمال‌های پسین', '(440, 22) posterior probabilities'),
      'y_pred = y_prob.argmax(axis=1)                    ' + L('قاعده تصمیم MAP (کد عددی کلاس)', 'MAP decision rule (encoded class id)'),
      '',
      'precision, recall, f1, _ = precision_recall_fscore_support(',
      '    y_test, y_pred, average="weighted", zero_division=0',
      ')',
      'accuracy = accuracy_score(y_test, y_pred)',
      'print(f"Accuracy : {accuracy:.4f}")',
      'print(f"Precision: {precision:.4f} | Recall: {recall:.4f} | F1: {f1:.4f}")',
      '',
      'cm = confusion_matrix(y_test, y_pred, labels=list(range(len(class_labels))))',
      'disp = ConfusionMatrixDisplay(cm, display_labels=class_labels)',
      'fig, ax = plt.subplots(figsize=(11, 10))',
      'disp.plot(ax=ax, xticks_rotation=90, cmap="Greens", colorbar=True, values_format="d")',
      'plt.title("Confusion Matrix — ' + name + '")',
      'plt.tight_layout()',
      'plt.show()'
    ].join('\n');
  }

  function cell5Code(en, key) {
    var L = function (fa, enText) { return '# ' + (en ? enText : fa); };
    var isTree = !!SHAP_TREE[key];
    if (isTree) {
      return [
        '# ══════════════════════════════════════════════════════════════════════════',
        '# Cell 5 — ' + (en ? 'XAI: SHAP TreeExplainer & Feature Importance' : 'توضیح‌پذیری: SHAP TreeExplainer و اهمیت ویژگی‌ها'),
        '# ══════════════════════════════════════════════════════════════════════════',
        'import shap',
        '',
        L('TreeExplainer مقدار Shapley را در زمان خطی روی ساختار درختان محاسبه می‌کند:',
          'TreeExplainer computes exact Shapley values on the tree structure in linear time:'),
        '# φ_i = Σ_{S ⊆ F\\{i}}  |S|! (|F|-|S|-1)! / |F|!  ·  [f(S∪{i}) - f(S)]',
        'explainer = shap.TreeExplainer(model)',
        'shap_values = np.asarray(explainer.shap_values(X_test[:200]))',
        '',
        'sample_idx = 0',
        'pred_class = int(y_prob[sample_idx].argmax())',
        'if shap_values.ndim == 3 and shap_values.shape[-1] == len(class_labels):',
        '    sv = shap_values[..., pred_class]             ' + L('(200, 7) — نسخه‌های جدید shap', '(200, 7) — recent shap versions'),
        'else:',
        '    sv = np.asarray(shap_values[pred_class])      ' + L('(200, 7) — قالب list', '(200, 7) — list format'),
        '',
        'ranking = (pd.DataFrame({"feature": FEATURES, "shap": sv[sample_idx]})',
        '           .assign(abs_shap=lambda d: d["shap"].abs())',
        '           .sort_values("abs_shap", ascending=False))',
        'print(ranking)',
        '',
        'shap.summary_plot(sv, X_test[:200], feature_names=FEATURES, plot_type="bar")'
      ].join('\n');
    }
    var isEnsemble = key === 'ensemble';
    return [
      '# ══════════════════════════════════════════════════════════════════════════',
      '# Cell 5 — ' + (en ? 'XAI: SHAP KernelExplainer (model-agnostic)' : 'توضیح‌پذیری: SHAP KernelExplainer (مستقل از مدل)'),
      '# ══════════════════════════════════════════════════════════════════════════',
      'import shap',
      '',
      L('مدل ' + (isEnsemble ? 'Ensemble' : MODEL_NAMES[key]) + ' درختی نیست؛ KernelExplainer مدل را جعبه‌سیاه می‌بیند و',
        'The ' + (isEnsemble ? 'Ensemble' : MODEL_NAMES[key]) + ' model is not a tree; KernelExplainer treats it as a black box and'),
      L('با وزن‌دهی به coalitions (نمونه‌گیری پس‌زمینه) مقدار Shapley را تقریب می‌زند.',
        'approximates Shapley values by weighting coalitions (background sampling).'),
      isEnsemble
        ? 'explain_fn = predict_proba                       ' + L('تابع احتمال Ensemble', 'the Ensemble probability function')
        : 'explain_fn = model.predict_proba                 ' + L('تابع احتمال مدل انتخاب‌شده', 'the selected model’s probability function'),
      'background = shap.sample(X_train, 50, random_state=42)',
      'explainer = shap.KernelExplainer(explain_fn, background)',
      'shap_values = explainer.shap_values(X_test[:20], nsamples=100)',
      '',
      'sample_idx = 0',
      'pred_class = int(y_prob[sample_idx].argmax())',
      'sv = np.asarray(shap_values)[..., pred_class] if np.asarray(shap_values).ndim == 3 \\',
      '     else np.asarray(shap_values[pred_class])',
      '',
      'ranking = (pd.DataFrame({"feature": FEATURES, "shap": sv[sample_idx]})',
      '           .assign(abs_shap=lambda d: d["shap"].abs())',
      '           .sort_values("abs_shap", ascending=False))',
      'print(ranking)',
      '',
      'shap.summary_plot(sv, X_test[:20], feature_names=FEATURES, plot_type="bar")'
    ].join('\n');
  }

  function cell6Code(en) {
    var L = function (fa, enText) { return '# ' + (en ? enText : fa); };
    return [
      '# ══════════════════════════════════════════════════════════════════════════',
      '# Cell 6 — ' + (en ? 'Prediction for your field (new data)' : 'پیش‌بینی برای زمین شما (داده‌های جدید)'),
      '# ══════════════════════════════════════════════════════════════════════════',
      'if user_input is not None:',
      '    u_prob = predict_proba(user_input.to_numpy(dtype=float))[0]   ' + L('احتمال هر ۲۲ محصول', 'probability of each of the 22 crops'),
      '    order = u_prob.argsort()[::-1][:3]                            ' + L('سه محصول برتر', 'top three crops'),
      '    for c in order:',
      '        print(f"{class_labels[c]:14s} {u_prob[c] * 100:6.2f}%")',
      'else:',
      '    print("' + (en ? 'Enter your field values in the Prediction Engine first.' : 'ابتدا مقادیر زمین خود را در موتور پیش‌بینی وارد کنید.') + '")'
    ].join('\n');
  }

  function buildCells(key, modelInfo, inputs, lang) {
    var en = resolveLang(lang) === 'en';
    var modelKey = MODEL_NAMES[key] ? key : 'ensemble';
    var defName = MODEL_NAMES[modelKey];
    var metrics = modelInfo && modelInfo.metrics ? modelInfo.metrics : null;
    var outputs = {
      c1: modelInfo ? 'Shape  : (2200, 8)\nClasses: 22' : '',
      c2: 'train: (1760, 7) | test: (440, 7)' + (inputs ? (en ? '\nuser_input: your field (7 values)' : '\nuser_input: زمین شما (۷ مقدار)') : ''),
      c3: en ? 'Model trained successfully.' : 'مدل با موفقیت آموزش دید.',
      c4: metrics ? (
        'Accuracy : ' + metrics.accuracy.toFixed(4) + '\n' +
        'Precision: ' + metrics.precision.toFixed(4) + ' | Recall: ' + metrics.recall.toFixed(4) + ' | F1: ' + metrics.f1.toFixed(4) + '\n' +
        (en ? 'Confusion matrix: 22 × 22 (diagonal = correct predictions)' : 'ماتریس درهم‌ریختگی: ۲۲ × ۲۲ (قطر اصلی = پیش‌بینی‌های صحیح)')
      ) : '',
      c5: en ? 'SHAP ranking computed for the explained class.' : 'رتبه‌بندی SHAP برای کلاس توضیح‌داده‌شده محاسبه شد.',
      c6: inputs ? (en ? 'Computing for your data…' : 'در حال محاسبه برای داده‌های شما…')
        : (en ? 'Enter your field data in the Prediction Engine to fill this cell.' : 'برای پر شدن این سلول، داده‌های زمین را در موتور پیش‌بینی وارد کنید.')
    };
    return [
      { n: 1, title: en ? 'Imports & Dataset Loading' : 'بارگذاری کتابخانه‌ها و دیتاست', code: cell1Code(en), output: outputs.c1 },
      { n: 2, title: en ? 'Label Encoding & 80/20 Stratified Split' : 'کدگذاری برچسب و تقسیم ۸۰/۲۰ طبقه‌بندی‌شده', code: cell2Code(en, inputs), output: outputs.c2 },
      { n: 3, title: (en ? 'Model Instantiation & Training — ' : 'ساخت و آموزش مدل — ') + defName, code: modelTrainCode(modelKey, en), output: outputs.c3 },
      { n: 4, title: en ? 'Model Benchmarking & Confusion Matrix' : 'ارزیابی مدل و ماتریس درهم‌ریختگی', code: cell4Code(en, defName), output: outputs.c4 },
      { n: 5, title: en ? 'XAI: SHAP Explainer & Feature Importance' : 'توضیح‌پذیری: SHAP و اهمیت ویژگی‌ها', code: cell5Code(en, modelKey), output: outputs.c5 },
      { n: 6, title: en ? 'Prediction for your field (new data)' : 'پیش‌بینی برای زمین شما (داده‌های جدید)', code: cell6Code(en), output: outputs.c6 }
    ];
  }

  return {
    buildCells: buildCells,
    MODEL_NAMES: MODEL_NAMES,
    SHAP_TREE: SHAP_TREE
  };
});
