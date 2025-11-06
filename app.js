// SRMS-P Web Application - 計算ロジック

// DOM要素の取得
const inputs = {
    measuredAngle: document.getElementById('measuredAngle'),
    targetSize: document.getElementById('targetSize'),
    angleError: document.getElementById('angleError'),
    sizeError: document.getElementById('sizeError'),
    calibration: document.getElementById('calibration')
};

const outputs = {
    estimatedDistance: document.getElementById('estimatedDistance'),
    viewAngle: document.getElementById('viewAngle'),
    maxCorrectionNeg: document.getElementById('maxCorrectionNeg'),
    maxCorrectionPos: document.getElementById('maxCorrectionPos'),
    errorRange: document.getElementById('errorRange')
};

const errorDisplay = {
    message: document.getElementById('errorMessage'),
    text: document.getElementById('errorText')
};

/**
 * エラーメッセージを表示
 */
function showError(message) {
    errorDisplay.text.textContent = message;
    errorDisplay.message.style.display = 'flex';
}

/**
 * エラーメッセージを非表示
 */
function hideError() {
    errorDisplay.message.style.display = 'none';
}

/**
 * メイン計算関数
 * 設計書のロジックに従って、すべての計算を実行
 */
function calculate() {
    // 入力値の取得
    const measuredAngle = parseFloat(inputs.measuredAngle.value);
    const targetSize = parseFloat(inputs.targetSize.value);
    const angleError = parseFloat(inputs.angleError.value);
    const sizeError = parseFloat(inputs.sizeError.value);
    const calibration = parseFloat(inputs.calibration.value);

    // 入力値の検証
    if (isNaN(measuredAngle) || isNaN(targetSize) || isNaN(angleError) || 
        isNaN(sizeError) || isNaN(calibration)) {
        clearOutputs();
        hideError();
        return;
    }

    // 0除算チェック
    if (measuredAngle === 0 || calibration === 0) {
        clearOutputs();
        showError('測角度または視角度が0です。正しい値を入力してください。');
        return;
    }

    try {
        // === A. 角度の計算（ラジアンへの変換） ===
        const viewAngle = measuredAngle * calibration; // ⑤ 視角度 (°)

        // 0除算チェック
        if (viewAngle === 0) {
            clearOutputs();
            showError('視角度が0になっています。測角度または視角度の値を確認してください。');
            return;
        }

        const angleRad = viewAngle * (Math.PI / 180); // ラジアンに変換

        // tan(角度)が0に近い場合のチェック
        if (Math.abs(Math.tan(angleRad)) < 0.0001) {
            clearOutputs();
            showError('角度が小さすぎて計算できません。測角度を大きくしてください。');
            return;
        }

        // === B. 基本距離の計算（tanを使用） ===
        const estimatedDistance = targetSize / Math.tan(angleRad); // ③ 推定距離 (m)
        
        // 参考値として補正数も計算（表示用）
        const correctionFactor = 60 / viewAngle; // ⑥ 補正数（参考値）

        // === C. 4パターンの誤差範囲の定義（⑨⑩用） ===
        const measuredAngleMin = measuredAngle - angleError;
        const measuredAngleMax = measuredAngle + angleError;
        const sizeMin = targetSize * (1 - sizeError / 100);
        const sizeMax = targetSize * (1 + sizeError / 100);

        // 0除算チェック
        if (measuredAngleMin <= 0 || measuredAngleMax <= 0) {
            clearOutputs();
            showError('予想角度誤差が大きすぎます。測角度より小さい値にしてください。');
            return;
        }

        const viewAngleMin = measuredAngleMin * calibration;
        const viewAngleMax = measuredAngleMax * calibration;

        // 0除算チェック
        if (viewAngleMin === 0 || viewAngleMax === 0) {
            clearOutputs();
            showError('誤差計算で視角度が0になっています。パラメータを確認してください。');
            return;
        }

        // === D. 4パターンの誤差距離の計算（⑨⑩用・tanを使用） ===
        const viewAngleMinRad = viewAngleMin * (Math.PI / 180);
        const viewAngleMaxRad = viewAngleMax * (Math.PI / 180);

        // tan(角度)が0に近い場合のチェック
        if (Math.abs(Math.tan(viewAngleMinRad)) < 0.0001 || Math.abs(Math.tan(viewAngleMaxRad)) < 0.0001) {
            clearOutputs();
            showError('誤差範囲の角度が小さすぎます。パラメータを調整してください。');
            return;
        }

        const distanceCase1 = sizeMin / Math.tan(viewAngleMinRad); // 角度小・寸法小
        const distanceCase2 = sizeMax / Math.tan(viewAngleMinRad); // 角度小・寸法大
        const distanceCase3 = sizeMin / Math.tan(viewAngleMaxRad); // 角度大・寸法小
        const distanceCase4 = sizeMax / Math.tan(viewAngleMaxRad); // 角度大・寸法大

        // === E. 主要な誤差出力の確定（⑨⑩） ===
        const maxCorrectionNeg = distanceCase3; // ⑨ 最大補正距離 (負) - 最も近い
        const maxCorrectionPos = distanceCase2; // ⑩ 最大補正距離 (正) - 最も遠い

        // === E2. 精度限界誤差範囲の計算（⑪・tanバージョン）- 固定1mm幅による距離変動 ===
        // 測角度に対して±0.5mm（合計1mm幅）のズレによる距離変動を計算
        const lowerAngleMm = measuredAngle - 0.5;
        const upperAngleMm = measuredAngle + 0.5;

        // 0除算チェック
        if (lowerAngleMm <= 0 || upperAngleMm <= 0) {
            clearOutputs();
            showError('測角度が小さすぎます(1mm以下)。より大きな値を入力してください。');
            return;
        }

        const lowerAngleDeg = lowerAngleMm * calibration;
        const upperAngleDeg = upperAngleMm * calibration;

        // 0除算チェック
        if (lowerAngleDeg === 0 || upperAngleDeg === 0) {
            clearOutputs();
            showError('精度計算で視角度が0になっています。視角度の値を確認してください。');
            return;
        }

        // ラジアンに変換
        const lowerAngleRad = lowerAngleDeg * (Math.PI / 180);
        const upperAngleRad = upperAngleDeg * (Math.PI / 180);

        // tan(角度)が0に近い場合のチェック
        if (Math.abs(Math.tan(lowerAngleRad)) < 0.0001 || Math.abs(Math.tan(upperAngleRad)) < 0.0001) {
            clearOutputs();
            showError('精度計算の角度が小さすぎます。測角度を大きくしてください。');
            return;
        }

        // 角度が小さいほど距離は遠く、角度が大きいほど距離は近い
        const distanceFar = targetSize / Math.tan(lowerAngleRad);  // 19.5mmの時の距離（遠い）
        const distanceNear = targetSize / Math.tan(upperAngleRad); // 20.5mmの時の距離（近い）

        const errorRange = distanceFar - distanceNear; // ⑪ 精度限界誤差範囲（1mm幅に内包される距離）

        // === F. 信頼度要素の計算 ===
        // 0除算チェック
        if (estimatedDistance === 0) {
            clearOutputs();
            showError('推定距離が0になっています。入力値を確認してください。');
            return;
        }

        const reliabilityFactorNeg = (estimatedDistance - maxCorrectionNeg) / estimatedDistance; // ⑬
        const reliabilityFactorPos = (maxCorrectionPos - estimatedDistance) / estimatedDistance; // ⑭

        // === G. 最終的な信頼度の計算 ===
        let reliability = (1 - ((reliabilityFactorNeg + reliabilityFactorPos) / 2)) * 100; // ④
        
        // 信頼度のクランプ（0%以下にならないように）
        if (reliability < 0) {
            reliability = 0;
        }

        // === 結果の表示 ===
        outputs.viewAngle.textContent = viewAngle.toFixed(3);
        outputs.estimatedDistance.textContent = estimatedDistance.toFixed(1);
        outputs.maxCorrectionNeg.textContent = maxCorrectionNeg.toFixed(1);
        outputs.maxCorrectionPos.textContent = maxCorrectionPos.toFixed(1);
        outputs.errorRange.textContent = errorRange.toFixed(1) + 'm';
        
        // エラーメッセージを非表示
        hideError();

    } catch (error) {
        console.error('計算エラー:', error);
        clearOutputs();
        showError('予期しないエラーが発生しました。入力値を確認してください。');
    }
}

/**
 * 出力フィールドをクリア
 */
function clearOutputs() {
    outputs.viewAngle.textContent = '---';
    outputs.estimatedDistance.textContent = '---';
    outputs.maxCorrectionNeg.textContent = '---';
    outputs.maxCorrectionPos.textContent = '---';
    outputs.errorRange.textContent = '---m';
}

/**
 * 入力値の保存（ローカルストレージ）
 */
function saveInputs() {
    const data = {
        measuredAngle: inputs.measuredAngle.value,
        targetSize: inputs.targetSize.value,
        angleError: inputs.angleError.value,
        sizeError: inputs.sizeError.value,
        calibration: inputs.calibration.value
    };
    localStorage.setItem('srms-p-inputs', JSON.stringify(data));
}

/**
 * 入力値の復元（ローカルストレージ）
 */
function loadInputs() {
    try {
        const saved = localStorage.getItem('srms-p-inputs');
        if (saved) {
            const data = JSON.parse(saved);
            if (data.measuredAngle) inputs.measuredAngle.value = data.measuredAngle;
            if (data.targetSize) inputs.targetSize.value = data.targetSize;
            if (data.angleError) inputs.angleError.value = data.angleError;
            if (data.sizeError) inputs.sizeError.value = data.sizeError;
        }
        
        // キャリブレーション値を読み込み（保存されていればそれを使用）
        const savedCalibration = localStorage.getItem('srms-p-calibration');
        if (savedCalibration) {
            inputs.calibration.value = savedCalibration;
            console.log('保存されたキャリブレーション値を読み込みました:', savedCalibration);
        }
    } catch (error) {
        console.error('データ復元エラー:', error);
    }
}

/**
 * イベントリスナーの設定
 */
function setupEventListeners() {
    // すべての入力フィールドに対して、変更時に計算を実行
    Object.values(inputs).forEach(input => {
        input.addEventListener('input', () => {
            calculate();
            saveInputs();
        });
    });

    // Enterキーでの送信を防止
    Object.values(inputs).forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                input.blur(); // フォーカスを外す
            }
        });
    });
}

/**
 * 視角度リストの管理
 */
const angleListManager = {
    // リストを取得
    getList: function() {
        try {
            const list = localStorage.getItem('srms-p-angle-list');
            return list ? JSON.parse(list) : [];
        } catch (error) {
            console.error('リスト取得エラー:', error);
            return [];
        }
    },
    
    // リストを保存
    saveList: function(list) {
        try {
            localStorage.setItem('srms-p-angle-list', JSON.stringify(list));
        } catch (error) {
            console.error('リスト保存エラー:', error);
        }
    },
    
    // 視角度を追加
    add: function(angle, distance = null) {
        const list = this.getList();
        const item = {
            id: Date.now(),
            angle: parseFloat(angle).toFixed(6),
            distance: distance ? parseFloat(distance).toFixed(1) : null,
            timestamp: new Date().toISOString()
        };
        list.unshift(item); // 先頭に追加
        this.saveList(list);
        this.render();
    },
    
    // 視角度を削除
    remove: function(id) {
        const list = this.getList().filter(item => item.id !== id);
        this.saveList(list);
        this.render();
    },
    
    // 視角度を使用
    use: function(angle) {
        inputs.calibration.value = angle;
        localStorage.setItem('srms-p-calibration', angle);
        calculate();
        alert(`視角度 ${angle}° を適用しました。`);
    },
    
    // リストを表示
    render: function() {
        const container = document.getElementById('angleListContent');
        const list = this.getList();
        
        if (list.length === 0) {
            container.innerHTML = '<div class="angle-list-empty">保存された視角度がありません</div>';
            return;
        }
        
        container.innerHTML = list.map(item => `
            <div class="angle-item">
                <div class="angle-item-info">
                    <div class="angle-item-value">視角度: ${item.angle}°</div>
                    ${item.distance ? `<div class="angle-item-distance">距離: ${item.distance}m で計算</div>` : '<div class="angle-item-distance">手動保存</div>'}
                </div>
                <div class="angle-item-actions">
                    <button class="angle-item-button use" onclick="angleListManager.use('${item.angle}')">この視角度を使用</button>
                    <button class="angle-item-button delete" onclick="angleListManager.remove(${item.id})">削除</button>
                </div>
            </div>
        `).join('');
    }
};

/**
 * キャリブレーション機能
 */
function performCalibration() {
    const knownDistance = parseFloat(document.getElementById('knownDistance').value);
    const knownSize = parseFloat(document.getElementById('knownSize').value);
    const measuredMm = parseFloat(document.getElementById('measuredMm').value);

    // 入力値のバリデーション
    if (isNaN(knownDistance) || isNaN(knownSize) || isNaN(measuredMm)) {
        alert('すべての値を入力してください。');
        return;
    }

    if (knownDistance <= 0 || knownSize <= 0 || measuredMm <= 0) {
        alert('すべての値は0より大きい必要があります。');
        return;
    }

    try {
        // 1. 真の視角度を計算（ラジアン）
        const angleRad = Math.atan(knownSize / knownDistance);
        
        // 2. ラジアンを角度（°）に変換
        const trueAngleDeg = angleRad * (180 / Math.PI);
        
        // 3. 1mmあたりの角度を計算
        const calculatedValue = trueAngleDeg / measuredMm;
        
        // 4. メイン画面の視角度フィールドに代入
        inputs.calibration.value = calculatedValue.toFixed(6);
        
        // 5. localStorageに保存
        localStorage.setItem('srms-p-calibration', calculatedValue.toFixed(6));
        
        // 6. リストに追加
        angleListManager.add(calculatedValue, knownDistance);
        
        // 7. 計算を再実行
        calculate();
        
        // 8. ユーザーに通知
        alert(
            `キャリブレーション完了！\n\n` +
            `真の視角度: ${trueAngleDeg.toFixed(4)}°\n` +
            `視角度(1mm=X°): ${calculatedValue.toFixed(6)}°\n\n` +
            `視角度リストに保存されました。`
        );
        
        console.log('キャリブレーション完了:', {
            knownDistance,
            knownSize,
            measuredMm,
            trueAngleDeg,
            calculatedValue
        });
        
    } catch (error) {
        console.error('キャリブレーションエラー:', error);
        alert('計算中にエラーが発生しました。');
    }
}

/**
 * 現在の視角度を保存
 */
function saveCurrentAngle() {
    const currentAngle = parseFloat(inputs.calibration.value);
    
    if (isNaN(currentAngle) || currentAngle <= 0) {
        alert('有効な視角度を入力してください。');
        return;
    }
    
    angleListManager.add(currentAngle);
    alert(`視角度 ${currentAngle.toFixed(6)}° をリストに保存しました。`);
}

/**
 * アプリケーション初期化
 */
function init() {
    console.log('SRMS-P Web Application initialized');
    
    // 保存されたデータの復元
    loadInputs();
    
    // イベントリスナーの設定
    setupEventListeners();
    
    // キャリブレーションボタンのイベントリスナー
    const calibrateButton = document.getElementById('calibrateButton');
    if (calibrateButton) {
        calibrateButton.addEventListener('click', performCalibration);
    }
    
    // 現在の視角度を保存ボタンのイベントリスナー
    const saveCurrentButton = document.getElementById('saveCurrentButton');
    if (saveCurrentButton) {
        saveCurrentButton.addEventListener('click', saveCurrentAngle);
    }
    
    // 視角度リストの開閉
    const angleListToggle = document.getElementById('angleListToggle');
    const angleListContent = document.getElementById('angleListContent');
    const angleListIcon = document.getElementById('angleListIcon');
    if (angleListToggle && angleListContent && angleListIcon) {
        angleListToggle.addEventListener('click', () => {
            if (angleListContent.style.display === 'none' || angleListContent.style.display === '') {
                angleListContent.style.display = 'flex';
                angleListIcon.textContent = '▼';
                angleListManager.render();
            } else {
                angleListContent.style.display = 'none';
                angleListIcon.textContent = '▶';
            }
        });
    }
    
    // 初期状態は閉じておく
    if (angleListContent) {
        angleListContent.style.display = 'none';
    }
    
    // リセットボタンのイベントリスナー
    const resetMeasuredAngle = document.getElementById('resetMeasuredAngle');
    const resetTargetSize = document.getElementById('resetTargetSize');
    
    if (resetMeasuredAngle) {
        resetMeasuredAngle.addEventListener('click', () => {
            inputs.measuredAngle.value = '';
            calculate();
            saveInputs();
        });
    }
    
    if (resetTargetSize) {
        resetTargetSize.addEventListener('click', () => {
            inputs.targetSize.value = '';
            calculate();
            saveInputs();
        });
    }
    
    // 初回計算
    calculate();
}

// DOMの読み込みが完了したら初期化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// データのエクスポート機能（デバッグ用）
window.exportData = function() {
    const data = {
        inputs: {
            measuredAngle: inputs.measuredAngle.value,
            targetSize: inputs.targetSize.value,
            angleError: inputs.angleError.value,
            sizeError: inputs.sizeError.value,
            calibration: inputs.calibration.value
        },
        outputs: {
            viewAngle: outputs.viewAngle.textContent,
            estimatedDistance: outputs.estimatedDistance.textContent,
            maxCorrectionNeg: outputs.maxCorrectionNeg.textContent,
            maxCorrectionPos: outputs.maxCorrectionPos.textContent,
            errorRange: outputs.errorRange.textContent
        },
        timestamp: new Date().toISOString()
    };
    console.log('Current Data:', data);
    return data;
};

