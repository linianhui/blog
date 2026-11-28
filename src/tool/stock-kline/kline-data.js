function getKlineData(param, callback) {
    var symbol = param.symbol;
    var v1InstrumentsParam = tickflow.tickflowParam(param);
    console.log("getKlineData v1InstrumentsParam", v1InstrumentsParam);
    tickflow.v1InstrumentsAsync(v1InstrumentsParam, function (stock) {
        console.log("getKlineData v1InstrumentsData", stock);
        var klineParam = {
            key: param.key,
            symbol: param.symbol,
            period: param.period,
            startDate: stock.data[0].ext.listing_date,
            endDate: blog.dateFormat(moment()),
            adjust: param.adjust,
        };
        if (!param.startDate) {
            klineParam.startDate = blog.dateAddDays(klineParam.endDate, -1000);
        }

        console.log("getKlineData klineParam", klineParam);
        var v1KlinesParam = tickflow.tickflowParam(klineParam);
        v1KlinesParam.count = blog.dateDiffDays(klineParam.endDate, klineParam.startDate) + 1;
        console.log("getKlineData v1KlinesParam", v1KlinesParam);
        var kline = tickflow.v1KlinesAsync(v1KlinesParam, function (data) {
            console.log("getKlineData v1KlinesData", data);
            callback({
                meta: stock.data[0],
                kline: data.data,
                exchange: tickflow.exchangeOf(klineParam.symbol)
            });
        });
    });
}

function buildKLineData(param, data, config) {
    if (blog.isNull(data)) {
        return;
    }
    var kline = data.kline;
    if (blog.isNull(kline)) {
        return;
    }
    var result = {};
    result.symbol = param.symbol;
    result.items = [];
    var count = kline.timestamp.length;
    result.count = count;
    // 涨跌幅模式使用接口原始 OHLC；amount 全为 0 时也无法用成交额/成交量计算均价
    var amountIsAllZero = kline.amount.every(value => value === 0);
    const useOriginalOhlc = config.priceChangeRatio || amountIsAllZero;
    var avgPrev = 0;
    if (!useOriginalOhlc) {
        avgPrev = blog.round(kline.amount[0] / kline.volume[0] / 100, 2);
    }
    let cumulativeClose = 0;
    for (var index = 0; index < count; index++) {
        var date = blog.dateFormat(moment(kline.timestamp[index]));
        var open;
        var close;
        var high;
        var low;
        var avg;
        let referencePrice;
        if (useOriginalOhlc) {
            open = kline.open[index];
            close = kline.close[index];
            high = kline.high[index];
            low = kline.low[index];
            avg = close;
            referencePrice = index === 0 ? open : kline.close[index - 1];
        } else {
            avg = blog.round(kline.amount[index] / kline.volume[index] / 100, 2);
            open = avgPrev;
            close = avg;
            high = Math.max(avg, avgPrev);
            low = Math.min(avg, avgPrev);
            referencePrice = avgPrev;
        }

        const changeRate = config.priceChangeRatio && referencePrice !== 0;
        const changeAmount = close - open;
        const dailyChangeRate = open === 0 ? 0 : (close - open) / open * 100;
        if (changeRate) {
            open = blog.round(cumulativeClose + (open / referencePrice - 1) * 100, 2);
            close = blog.round(cumulativeClose + (close / referencePrice - 1) * 100, 2);
            high = blog.round(cumulativeClose + (high / referencePrice - 1) * 100, 2);
            low = blog.round(cumulativeClose + (low / referencePrice - 1) * 100, 2);
            avg = blog.round(cumulativeClose + (avg / referencePrice - 1) * 100, 2);
            cumulativeClose = close;
        }
        if (!useOriginalOhlc) {
            avgPrev = blog.round(kline.amount[index] / kline.volume[index] / 100, 2);
        }

        result.items.push({
            日期: date,
            open: open,
            close: close,
            high: high,
            low: low,
            开盘价: open,
            最高价: high,
            最低价: low,
            收盘价: close,
            涨跌额: blog.round(changeAmount, 2),
            涨跌幅: changeRate ? blog.round(dailyChangeRate, 2) : blog.round((close - open) / open * 100, 2),
            成交量: kline.volume[index] * 100,
            成交额: kline.amount[index],
            均价: avg,
            换手率: 1,
        });
    }
    return result;
}

function calculateKLine(klineData) {
    if (blog.isNull(klineData) || blog.isNull(klineData.config)) {
        console.log("calculateKLine param error", klineData);
        return;
    }
    if (blog.isEmptyArray(klineData.items)) {
        console.log("calculateKLine klineData.items is empty", klineData);
        return;
    }
    console.log("calculateKLine begin", klineData, klineData.config);
    klineData.config.ma.priceChangeRatio = klineData.config.priceChangeRatio;
    klineData.config.boll.priceChangeRatio = klineData.config.priceChangeRatio;
    kline.calculateAndSetMA(klineData.items, klineData.config.ma);
    kline.calculateAndSetMADIFF(klineData.items, klineData.config.madiff);
    kline.calculateAndSetMACD(klineData.items, klineData.config.macd);
    kline.calculateAndSetBOLL(klineData.items, klineData.config.boll);
    kline.calculateAndSetOBV(klineData.items, klineData.config.obv);
    kline.calculateAndSetKDJ(klineData.items, klineData.config.kdj);
    console.log("calculateKLine end", klineData, klineData.config);
    console.log("calculateKLine end last item", klineData.items[klineData.items.length - 1]);
}