/*
 * i18n.js
 *
 * Simple internationalization helper. Defines translation keys for English
 * and Arabic, exposes a translation function `t(key)` and language
 * switching via `setLang(lang)`. It updates elements with
 * `data-i18n-key` attributes on the fly.
 */

(() => {
  const I18N = {
    currentLang: 'en',
    strings: {
      en: {
        appTitle: 'Concrete Mix Intelligence (CMI)',
        appTagline: 'Secret Cement Edition',
        preparedBy: 'Prepared by',
        materialsHeader: '1. Materials & PSD',
        targetHeader: '2. Target Mix & Andreassen Curve',
        optimizationHeader: '3. Aggregate Optimization',
        mixDesignHeader: '4. Mix Design (Absolute Volume)',
        brainHeader: '5. Factory Brain (Experience & Prediction)',
        reportHeader: '6. Reporting & Print',
        addMaterial: 'Add / Update Material',
        generateIdeal: 'Generate Ideal Curve',
        runOptimization: 'Run Optimization',
        calculateMix: 'Calculate Mix',
        saveExperience: 'Save as Experience',
        calibrateBrain: 'Calibrate Brain',
        predictPerformance: 'Predict Performance',
        printReport: 'Print / Export Report',
        loadExample: 'Load Example',
        saveBrain: 'Save Brain',
        loadBrain: 'Load Brain',
        resetBrain: 'Reset Brain',
        languageToggle: 'EN / عربي',
        materialsName: 'Material Name',
        materialsType: 'Type',
        materialsSG: 'Specific Gravity',
        materialsCost: 'Cost per ton',
        typeCoarse: 'Coarse Aggregate',
        typeFine: 'Fine Aggregate',
        typeCement: 'Cement',
        typeSCM: 'SCM',
        sieveAnalysis: 'Sieve Analysis (% passing)',
        materialList: 'Materials List',
        actions: 'Actions',
        loadBtn: 'Load',
        deleteBtn: 'Delete',
        concreteType: 'Concrete Type',
        dMax: 'Dmax (mm)',
        dMin: 'Dmin (mm)',
        qValue: 'q (Modulus)',
        selectAggregates: 'Select up to 3 aggregates to optimize',
        mixInputs: 'Mix Inputs',
        cementContent: 'Cement Content (kg/m³)',
        binderType: 'Binder Type',
        wcRatio: 'Water/Cement Ratio',
        airPercent: 'Entrapped Air (%)',
        orderVolume: 'Order Volume (m³)',
        brainCode: 'Brain Code',
        slumpInput: 'Measured slump (mm)',
        strength2d: 'f2 (MPa)',
        strength7d: 'f7 (MPa)',
        strength28d: 'f28 (MPa)',
        strength90d: 'f90 (MPa)',
        spType: 'SP Type',
        spDosage: 'SP Dosage (% of cement)',
        pasteVolume: 'Paste Volume',
        packingIndex: 'Packing Index',
        predictedSlump: 'Predicted slump (mm)',
        predictedStrength: 'Predicted strength (MPa)',
        notes: 'Notes',
        exampleWarning: 'This example demonstrates how the system works.',
        calibrated: 'Calibrated',
        mixes: 'Mixes',
        predictedPerformance: 'Predicted Performance',
      },
      ar: {
        appTitle: 'ذكاء الخلطات الخرسانية (CMI)',
        appTagline: 'إصدار سيكرت سيمنت',
        preparedBy: 'أعدَّه',
        materialsHeader: '١. تعريف المواد وتدرج المناخل',
        targetHeader: '٢. التوزيع المثالي ومنحنى أندريسن',
        optimizationHeader: '٣. تحسين نسب الركام',
        mixDesignHeader: '٤. تصميم الخلطة (الحجم المطلق)',
        brainHeader: '٥. العقل الخرساني (الخبرة والتنبؤ)',
        reportHeader: '٦. التقارير والطباعة',
        addMaterial: 'إضافة / تحديث مادة',
        generateIdeal: 'رسم المنحنى المثالي',
        runOptimization: 'تشغيل التحسين',
        calculateMix: 'احسب الخلطة',
        saveExperience: 'حفظ كخبرة',
        calibrateBrain: 'معايرة العقل',
        predictPerformance: 'تنبؤ بالأداء',
        printReport: 'طباعة / تصدير التقرير',
        loadExample: 'تحميل مثال',
        saveBrain: 'حفظ العقل',
        loadBrain: 'تحميل العقل',
        resetBrain: 'إعادة ضبط العقل',
        languageToggle: 'EN / عربي',
        materialsName: 'اسم المادة',
        materialsType: 'النوع',
        materialsSG: 'الوزن النوعي',
        materialsCost: 'السعر للطن',
        typeCoarse: 'ركام خشن',
        typeFine: 'ركام ناعم',
        typeCement: 'أسمنت',
        typeSCM: 'مادة إسمنتية فرعية',
        sieveAnalysis: 'نتائج المناخل (٪ مارة)',
        materialList: 'قائمة المواد',
        actions: 'إجراءات',
        loadBtn: 'تحميل',
        deleteBtn: 'حذف',
        concreteType: 'نوع الخرسانة',
        dMax: 'أقصى حجم (مم)',
        dMin: 'أدنى حجم (مم)',
        qValue: 'معامل التوزيع q',
        selectAggregates: 'اختر حتى 3 مواد للتعديل',
        mixInputs: 'مدخلات الخلطة',
        cementContent: 'كمية الأسمنت (كجم/م³)',
        binderType: 'نوع البايندر',
        wcRatio: 'نسبة ماء / أسمنت',
        airPercent: 'هواء محبوس (%)',
        orderVolume: 'حجم الطلبية (م³)',
        brainCode: 'رمز العقل',
        slumpInput: 'الركود المقاس (مم)',
        strength2d: 'قوة عمر يومين (MPa)',
        strength7d: 'قوة عمر ٧ أيام (MPa)',
        strength28d: 'قوة عمر ٢٨ يوم (MPa)',
        strength90d: 'قوة عمر ٩٠ يوم (MPa)',
        spType: 'نوع المضاف',
        spDosage: 'جرعة المضاف (٪ من الأسمنت)',
        pasteVolume: 'حجم العجينة',
        packingIndex: 'مؤشر الرص',
        predictedSlump: 'الركود المتوقع (مم)',
        predictedStrength: 'القوة المتوقعة (MPa)',
        notes: 'ملاحظات',
        exampleWarning: 'هذا المثال يوضح كيفية عمل النظام.',
        calibrated: 'معاير',
        mixes: 'الخلطات',
        predictedPerformance: 'الأداء المتوقع',
      },
    },
    t(key) {
      const lang = this.currentLang;
      const dict = this.strings[lang] || {};
      return dict[key] || key;
    },
    setLang(lang) {
      if (lang !== 'en' && lang !== 'ar') return;
      this.currentLang = lang;
      // Update document direction
      if (lang === 'ar') {
        document.documentElement.dir = 'rtl';
      } else {
        document.documentElement.dir = 'ltr';
      }
      // Update all elements with data-i18n-key
      document.querySelectorAll('[data-i18n-key]').forEach((el) => {
        const key = el.getAttribute('data-i18n-key');
        el.textContent = this.t(key);
      });
      // Update placeholders on inputs if needed (not used currently)
    },
  };

  window.I18N = I18N;
})();