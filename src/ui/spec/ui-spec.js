// 由 tools/ardot-sync/export-ui-spec.mjs 同次生成，禁止手改
export const UI_SPEC = {
  "meta": {
    "DESIGN_FILE": "763212787921132",
    "BASE_W": 430,
    "BASE_H": 932,
    "DPR": 3,
    "CANVAS_W": 1290,
    "CANVAS_H": 2796,
    "SAFE_BASE": 177,
    "SAFE_PT": 59,
    "CONTENT_BASE_H": 873,
    "GROUND": "A",
    "SOURCE": "connector",
    "flatten": 1,
    "generatedAt": "2026-12-29",
    "nodeCount": 161,
    "excludedCount": 26,
    "filterList": [
      "guide:",
      "group:safeArea",
      "C_"
    ],
    "screens": [
      "camp",
      "loading",
      "origin",
      "start"
    ],
    "overlays": [
      "briefing",
      "settings"
    ]
  },
  "screens": {
    "loading": [
      {
        "id": "4:1",
        "name": "screen:loading",
        "type": "FRAME",
        "parentId": null,
        "screen": "screen:loading",
        "coordSpace": "root",
        "safeArea": "content",
        "x": 0,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none"
      },
      {
        "id": "4:2",
        "name": "bg:loadingSky",
        "type": "FRAME",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "STRETCH",
          "v": "STRETCH"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "gradient": {
          "type": "GRADIENT_LINEAR",
          "transform": [
            [
              0,
              1,
              0
            ],
            [
              -1,
              0,
              1
            ]
          ],
          "stops": [
            {
              "position": 0,
              "color": "#0f1417",
              "alpha": 1
            },
            {
              "position": 0.65,
              "color": "#1c1c17",
              "alpha": 1
            },
            {
              "position": 1,
              "color": "#0a0d0d",
              "alpha": 1
            }
          ],
          "opacity": 1
        }
      },
      {
        "id": "4:3",
        "name": "img:horizon",
        "type": "FRAME",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 1120,
        "w": 1290,
        "h": 900,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none"
      },
      {
        "id": "4:4",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:3",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 595,
        "w": 1290,
        "h": 305,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#2a241d",
        "fillOpacity": 1
      },
      {
        "id": "4:5",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:3",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 930,
        "y": 210,
        "w": 70,
        "h": 440,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#4b3d2e",
        "fillOpacity": 1
      },
      {
        "id": "4:6",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:3",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 918,
        "y": 210,
        "w": 94,
        "h": 12,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#6b5238",
        "fillOpacity": 1
      },
      {
        "id": "4:7",
        "name": "Ellipse",
        "type": "ELLIPSE",
        "parentId": "4:3",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 956,
        "y": 187,
        "w": 18,
        "h": 18,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8a24a",
        "fillOpacity": 1
      },
      {
        "id": "4:8",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:3",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 650,
        "w": 1290,
        "h": 0,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "textStroke": "#6b5238",
        "strokeOpacity": 1
      },
      {
        "id": "4:9",
        "name": "Ellipse",
        "type": "ELLIPSE",
        "parentId": "4:3",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 290,
        "y": 535,
        "w": 180,
        "h": 180,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8923a",
        "fillOpacity": 0.16
      },
      {
        "id": "4:10",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:3",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 364.772491,
        "y": 560,
        "w": 30.455017,
        "h": 90,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8923a",
        "fillOpacity": 1
      },
      {
        "id": "4:11",
        "name": "Ellipse",
        "type": "ELLIPSE",
        "parentId": "4:3",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 146,
        "y": 521,
        "w": 68,
        "h": 68,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#787066",
        "fillOpacity": 0.25
      },
      {
        "id": "4:12",
        "name": "Ellipse",
        "type": "ELLIPSE",
        "parentId": "4:3",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 179,
        "y": 484,
        "w": 52,
        "h": 52,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#787066",
        "fillOpacity": 0.18
      },
      {
        "id": "4:13",
        "name": "txt:title",
        "type": "TEXT",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 520,
        "w": 1290,
        "h": 151,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#f0e6d2",
        "fillOpacity": 1,
        "content": "灰烬行者",
        "fontSize": 104,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:14",
        "name": "txt:subtitle",
        "type": "TEXT",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 660,
        "w": 1290,
        "h": 49,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "ASHEN WALKER · 核战后二百年 · 被流放者",
        "fontSize": 34,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:15",
        "name": "txt:slogan1",
        "type": "TEXT",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 900,
        "w": 1290,
        "h": 61,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "他们划掉了你的名字。",
        "fontSize": 42,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:16",
        "name": "txt:slogan2",
        "type": "TEXT",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 970,
        "w": 1290,
        "h": 61,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "你还得再撑七天。",
        "fontSize": 42,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:17",
        "name": "frame:progressCard",
        "type": "FRAME",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 165,
        "y": 1845,
        "w": 960,
        "h": 252,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#141717",
        "fillOpacity": 0.88,
        "textStroke": "#c79c5c",
        "strokeOpacity": 0.45
      },
      {
        "id": "4:18",
        "name": "txt:progressLabel",
        "type": "TEXT",
        "parentId": "4:17",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 42,
        "y": 42,
        "w": 700,
        "h": 49,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "ROVER-7 · 正在校准频段",
        "fontSize": 34,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:19",
        "name": "frame:progressBarBg",
        "type": "FRAME",
        "parentId": "4:17",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 42,
        "y": 135,
        "w": 876,
        "h": 18,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#33302b",
        "fillOpacity": 1
      },
      {
        "id": "4:20",
        "name": "frame:progressBarFill",
        "type": "FRAME",
        "parentId": "4:17",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 42,
        "y": 135,
        "w": 220,
        "h": 18,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#d98a3c",
        "fillOpacity": 1
      },
      {
        "id": "4:21",
        "name": "txt:progressPct",
        "type": "TEXT",
        "parentId": "4:17",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 690,
        "y": 176,
        "w": 228,
        "h": 49,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8f4f8",
        "fillOpacity": 1,
        "content": "0%",
        "fontSize": 34,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "RIGHT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:22",
        "name": "txt:icpFiling",
        "type": "TEXT",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 2115,
        "w": 1290,
        "h": 43,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 0.82,
        "visible": true,
        "fillHex": "#eaf8ff",
        "fillOpacity": 1,
        "content": "【待填：服务备案号】",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:23",
        "name": "txt:icpEntity",
        "type": "TEXT",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 2154,
        "w": 1290,
        "h": 43,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 0.82,
        "visible": true,
        "fillHex": "#eaf8ff",
        "fillOpacity": 1,
        "content": "摩若游戏（广州）有限公司",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:24",
        "name": "img:cadpa8",
        "type": "FRAME",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 72,
        "y": 72,
        "w": 150,
        "h": 186,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "imageHash": "257e79bc657bccc166504123117b9d5d9303de02",
        "imageFit": "FILL",
        "imageOpacity": 1,
        "imageTransform": [
          [
            1,
            0,
            0
          ],
          [
            0,
            1,
            0
          ]
        ]
      },
      {
        "id": "4:25",
        "name": "frame:healthAdvice",
        "type": "FRAME",
        "parentId": "4:1",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 48,
        "y": 2397,
        "w": 1194,
        "h": 364,
        "constraints": {
          "h": "STRETCH",
          "v": "MAX"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#0d0f12",
        "fillOpacity": 0.78
      },
      {
        "id": "4:26",
        "name": "txt:healthAdvice1",
        "type": "TEXT",
        "parentId": "4:25",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 58,
        "w": 1194,
        "h": 48,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8f4f8",
        "fillOpacity": 1,
        "content": "抵制不良游戏，拒绝盗版游戏。",
        "fontSize": 33,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:27",
        "name": "txt:healthAdvice2",
        "type": "TEXT",
        "parentId": "4:25",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 112,
        "w": 1194,
        "h": 48,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8f4f8",
        "fillOpacity": 1,
        "content": "注意自我保护，谨防受骗上当。",
        "fontSize": 33,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:28",
        "name": "txt:healthAdvice3",
        "type": "TEXT",
        "parentId": "4:25",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 166,
        "w": 1194,
        "h": 48,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8f4f8",
        "fillOpacity": 1,
        "content": "适度游戏益脑，沉迷游戏伤身。",
        "fontSize": 33,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:29",
        "name": "txt:healthAdvice4",
        "type": "TEXT",
        "parentId": "4:25",
        "screen": "screen:loading",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 220,
        "w": 1194,
        "h": 48,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8f4f8",
        "fillOpacity": 1,
        "content": "合理安排时间，享受健康生活。",
        "fontSize": 33,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      }
    ],
    "start": [
      {
        "id": "4:35",
        "name": "screen:start",
        "type": "FRAME",
        "parentId": null,
        "screen": "screen:start",
        "coordSpace": "root",
        "safeArea": "content",
        "x": 0,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none"
      },
      {
        "id": "4:36",
        "name": "bg:startSky",
        "type": "FRAME",
        "parentId": "4:35",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "STRETCH",
          "v": "STRETCH"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "gradient": {
          "type": "GRADIENT_LINEAR",
          "transform": [
            [
              0,
              1,
              0
            ],
            [
              -1,
              0,
              1
            ]
          ],
          "stops": [
            {
              "position": 0,
              "color": "#0f1417",
              "alpha": 1
            },
            {
              "position": 0.6,
              "color": "#1f1c17",
              "alpha": 1
            },
            {
              "position": 1,
              "color": "#0a0d0d",
              "alpha": 1
            }
          ],
          "opacity": 1
        }
      },
      {
        "id": "4:37",
        "name": "img:horizon",
        "type": "FRAME",
        "parentId": "4:35",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 1320,
        "w": 1290,
        "h": 900,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none"
      },
      {
        "id": "4:38",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 565,
        "w": 1290,
        "h": 335,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#25201a",
        "fillOpacity": 1
      },
      {
        "id": "4:39",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 930,
        "y": 180,
        "w": 70,
        "h": 440,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#4b3d2e",
        "fillOpacity": 1
      },
      {
        "id": "4:40",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 918,
        "y": 180,
        "w": 94,
        "h": 12,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#6b5238",
        "fillOpacity": 1
      },
      {
        "id": "4:41",
        "name": "Ellipse",
        "type": "ELLIPSE",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 955,
        "y": 156,
        "w": 20,
        "h": 20,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8a24a",
        "fillOpacity": 1
      },
      {
        "id": "4:42",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 70,
        "y": 420,
        "w": 140,
        "h": 200,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#332b23",
        "fillOpacity": 1
      },
      {
        "id": "4:43",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 70,
        "y": 420,
        "w": 140,
        "h": 0,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "textStroke": "#6b5238",
        "strokeOpacity": 1
      },
      {
        "id": "4:44",
        "name": "Ellipse",
        "type": "ELLIPSE",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 110,
        "y": 350,
        "w": 60,
        "h": 60,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#787066",
        "fillOpacity": 0.22
      },
      {
        "id": "4:45",
        "name": "Ellipse",
        "type": "ELLIPSE",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 143,
        "y": 308,
        "w": 44,
        "h": 44,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#787066",
        "fillOpacity": 0.15
      },
      {
        "id": "4:46",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 620,
        "w": 1290,
        "h": 0,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "textStroke": "#6b5238",
        "strokeOpacity": 1
      },
      {
        "id": "4:47",
        "name": "Ellipse",
        "type": "ELLIPSE",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 300,
        "y": 495,
        "w": 200,
        "h": 200,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8923a",
        "fillOpacity": 0.16
      },
      {
        "id": "4:48",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:37",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 383.203735,
        "y": 520,
        "w": 33.592529,
        "h": 100,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8923a",
        "fillOpacity": 1
      },
      {
        "id": "4:49",
        "name": "txt:roverStatus",
        "type": "TEXT",
        "parentId": "4:35",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 245,
        "w": 1290,
        "h": 43,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "ROVER-7 · 流放者 A-07 · 状态：存活",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:50",
        "name": "txt:gameTitle",
        "type": "TEXT",
        "parentId": "4:35",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 330,
        "w": 1290,
        "h": 174,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#f0e6d2",
        "fillOpacity": 1,
        "content": "灰烬行者",
        "fontSize": 120,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:51",
        "name": "txt:gameEn",
        "type": "TEXT",
        "parentId": "4:35",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 490,
        "w": 1290,
        "h": 55,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "ASHEN WALKER",
        "fontSize": 38,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:52",
        "name": "txt:slogan",
        "type": "TEXT",
        "parentId": "4:35",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 620,
        "w": 1290,
        "h": 140,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "他们划掉了你的名字。\n你还得再撑七天。",
        "fontSize": 44,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "value": 70,
          "unit": "PIXELS"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:53",
        "name": "txt:intro",
        "type": "TEXT",
        "parentId": "4:35",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 120,
        "y": 830,
        "w": 1050,
        "h": 240,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c8c4bc",
        "fillOpacity": 1,
        "content": "烬历二百年，核大战的冬天早已过去。世界没有变好，也没有彻底死去——灰水城围着滤水塔重新长出了城墙、配给和秩序，也长出了新的规矩：多余的人，从七号闸赶进灰峡。你是其中之一。一台半格电的 ROVER-7，是你唯一的行李。撑过七夜，在旧中继塔发出信号；东岸只承认还活着的人。白天出去翻找，天黑前回来筑墙。第七夜之后，告诉世界：我还活着。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "value": 48,
          "unit": "PIXELS"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:56",
        "name": "bind:startBtn",
        "type": "INSTANCE",
        "parentId": "4:35",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 265,
        "y": 2120,
        "w": 760,
        "h": 150,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "cornerRadius": 8,
        "layout": "none",
        "fillHex": "#c7823b",
        "fillOpacity": 1,
        "mainComponentId": "4:54"
      },
      {
        "id": "4:56;4:55",
        "name": "txt:buttonLabel",
        "type": "TEXT",
        "parentId": "4:56",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 42,
        "w": 760,
        "h": 64,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#18130e",
        "fillOpacity": 1,
        "content": "开始求生",
        "fontSize": 44,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:57",
        "name": "txt:goal",
        "type": "TEXT",
        "parentId": "4:35",
        "screen": "screen:start",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 2340,
        "w": 1290,
        "h": 43,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "最终目标：活过第七夜，把名字送到东岸",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      }
    ],
    "origin": [
      {
        "id": "4:74",
        "name": "screen:origin",
        "type": "FRAME",
        "parentId": null,
        "screen": "screen:origin",
        "coordSpace": "root",
        "safeArea": "content",
        "x": 0,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none"
      },
      {
        "id": "4:75",
        "name": "bg:originSky",
        "type": "FRAME",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "STRETCH",
          "v": "STRETCH"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#101417",
        "fillOpacity": 1
      },
      {
        "id": "4:76",
        "name": "txt:originTitle",
        "type": "TEXT",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 90,
        "y": 260,
        "w": 1110,
        "h": 104,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#f0e6d2",
        "fillOpacity": 1,
        "content": "选择你的过去",
        "fontSize": 72,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:77",
        "name": "txt:originDesc",
        "type": "TEXT",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 90,
        "y": 380,
        "w": 1110,
        "h": 132,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c8c4bc",
        "fillOpacity": 1,
        "content": "选择你被赶出灰水城之前的那段过去。前 3 名初始可选；水站工 / 铁锈帮逃徒 / 测绘员 / 长夜行者分别在 D1–D4 最终日成功后解锁。它不会替你决定结局，但会一直影响你怎样活下去。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "value": 48,
          "unit": "PIXELS"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "6:1",
        "name": "bind:originConfirmBtn",
        "type": "INSTANCE",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 265,
        "y": 2380,
        "w": 760,
        "h": 150,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "cornerRadius": 8,
        "layout": "none",
        "fillHex": "#c7823b",
        "fillOpacity": 1,
        "mainComponentId": "4:54"
      },
      {
        "id": "6:1;4:55",
        "name": "txt:buttonLabel",
        "type": "TEXT",
        "parentId": "6:1",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 42,
        "w": 760,
        "h": 64,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#18130e",
        "fillOpacity": 1,
        "content": "确认选择",
        "fontSize": 44,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:214",
        "name": "bind:originScavenger",
        "type": "FRAME",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 548,
        "w": 1210,
        "h": 236,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "cornerRadius": 16,
        "layout": "none",
        "fillHex": "#2b2116",
        "fillOpacity": 1,
        "textStroke": "#ffba66",
        "strokeOpacity": 1
      },
      {
        "id": "42:215",
        "name": "txt:originName_scav",
        "type": "TEXT",
        "parentId": "42:214",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 12,
        "w": 700,
        "h": 60,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#ffba66",
        "fillOpacity": 1,
        "content": "拾荒客",
        "fontSize": 40,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:216",
        "name": "txt:originState_scav",
        "type": "TEXT",
        "parentId": "42:214",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 730,
        "y": 20,
        "w": 452,
        "h": 44,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#ffba66",
        "fillOpacity": 1,
        "content": "● 已选",
        "fontSize": 26,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "RIGHT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:217",
        "name": "txt:originQuote_scav",
        "type": "TEXT",
        "parentId": "42:214",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 76,
        "w": 1154,
        "h": 40,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "「破烂不是垃圾。只是还没找到用它的地方。」",
        "fontSize": 27,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:218",
        "name": "txt:originStats_scav",
        "type": "TEXT",
        "parentId": "42:214",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 118,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c8c4bc",
        "fillOpacity": 1,
        "content": "生命 100 · 饱食 65 · 水分 65 · 体5 力5 敏6 感5",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:219",
        "name": "txt:originPassive_scav",
        "type": "TEXT",
        "parentId": "42:214",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 154,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#d98a3c",
        "fillOpacity": 1,
        "content": "被动 · 破烂行家：搜刮结算时，废料额外 +1、瓶盖额外 +20%。",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:220",
        "name": "txt:originLock_scav",
        "type": "TEXT",
        "parentId": "42:214",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 190,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#6f8371",
        "fillOpacity": 1,
        "content": "已解锁 · 初始可选",
        "fontSize": 22,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:221",
        "name": "bind:originDeserter",
        "type": "FRAME",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 796,
        "w": 1210,
        "h": 236,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "cornerRadius": 16,
        "layout": "none",
        "fillHex": "#141718",
        "fillOpacity": 1,
        "textStroke": "#c79c5c",
        "strokeOpacity": 0.5
      },
      {
        "id": "42:222",
        "name": "txt:originName_deserter",
        "type": "TEXT",
        "parentId": "42:221",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 12,
        "w": 700,
        "h": 60,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#f0e6d2",
        "fillOpacity": 1,
        "content": "逃兵",
        "fontSize": 40,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:223",
        "name": "txt:originState_deserter",
        "type": "TEXT",
        "parentId": "42:221",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 730,
        "y": 20,
        "w": 452,
        "h": 44,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#9eaf98",
        "fillOpacity": 1,
        "content": "○ 可选",
        "fontSize": 26,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "RIGHT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:224",
        "name": "txt:originQuote_deserter",
        "type": "TEXT",
        "parentId": "42:221",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 76,
        "w": 1154,
        "h": 40,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "「枪比人可靠。至少它不会半夜跑掉。」",
        "fontSize": 27,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:225",
        "name": "txt:originStats_deserter",
        "type": "TEXT",
        "parentId": "42:221",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 118,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c8c4bc",
        "fillOpacity": 1,
        "content": "生命 110 · 饱食 70 · 水分 65 · 体6 力7 敏4 感4",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:226",
        "name": "txt:originPassive_deserter",
        "type": "TEXT",
        "parentId": "42:221",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 154,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#d98a3c",
        "fillOpacity": 1,
        "content": "被动 · 旧军装：营地防御 +4；持枪迎击时战力额外 +2。",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:227",
        "name": "txt:originLock_deserter",
        "type": "TEXT",
        "parentId": "42:221",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 190,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#6f8371",
        "fillOpacity": 1,
        "content": "已解锁 · 初始可选",
        "fontSize": 22,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:228",
        "name": "bind:originDoctor",
        "type": "FRAME",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 1044,
        "w": 1210,
        "h": 236,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "cornerRadius": 16,
        "layout": "none",
        "fillHex": "#141718",
        "fillOpacity": 1,
        "textStroke": "#c79c5c",
        "strokeOpacity": 0.5
      },
      {
        "id": "42:229",
        "name": "txt:originName_medic",
        "type": "TEXT",
        "parentId": "42:228",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 12,
        "w": 700,
        "h": 60,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#f0e6d2",
        "fillOpacity": 1,
        "content": "赤脚医生",
        "fontSize": 40,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:230",
        "name": "txt:originState_medic",
        "type": "TEXT",
        "parentId": "42:228",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 730,
        "y": 20,
        "w": 452,
        "h": 44,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#9eaf98",
        "fillOpacity": 1,
        "content": "○ 可选",
        "fontSize": 26,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "RIGHT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:231",
        "name": "txt:originQuote_medic",
        "type": "TEXT",
        "parentId": "42:228",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 76,
        "w": 1154,
        "h": 40,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "「我救过很多人。可惜他们大多没撑到下一天。」",
        "fontSize": 27,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:232",
        "name": "txt:originStats_medic",
        "type": "TEXT",
        "parentId": "42:228",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 118,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c8c4bc",
        "fillOpacity": 1,
        "content": "生命 95 · 饱食 75 · 水分 70 · 体5 力4 敏5 感7",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:233",
        "name": "txt:originPassive_medic",
        "type": "TEXT",
        "parentId": "42:228",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 154,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#d98a3c",
        "fillOpacity": 1,
        "content": "被动 · 战地手艺：急救包多恢复 15 点生命；白天休整额外恢复 4 点生命。",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:234",
        "name": "txt:originLock_medic",
        "type": "TEXT",
        "parentId": "42:228",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 190,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#6f8371",
        "fillOpacity": 1,
        "content": "已解锁 · 初始可选",
        "fontSize": 22,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:235",
        "name": "bind:originWaterworker",
        "type": "FRAME",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 1292,
        "w": 1210,
        "h": 236,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "cornerRadius": 16,
        "layout": "none",
        "fillHex": "#101214",
        "fillOpacity": 1,
        "textStroke": "#4a4d47",
        "strokeOpacity": 0.5
      },
      {
        "id": "42:236",
        "name": "txt:originName_waterworker",
        "type": "TEXT",
        "parentId": "42:235",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 12,
        "w": 700,
        "h": 60,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#6f7a72",
        "fillOpacity": 1,
        "content": "水站工",
        "fontSize": 40,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:237",
        "name": "txt:originState_waterworker",
        "type": "TEXT",
        "parentId": "42:235",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 730,
        "y": 20,
        "w": 452,
        "h": 44,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#a86a52",
        "fillOpacity": 1,
        "content": "未解锁",
        "fontSize": 26,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "RIGHT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:238",
        "name": "txt:originQuote_waterworker",
        "type": "TEXT",
        "parentId": "42:235",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 76,
        "w": 1154,
        "h": 40,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#68726b",
        "fillOpacity": 1,
        "content": "「城里的水也是人一桶一桶抬上去的。」",
        "fontSize": 27,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:239",
        "name": "txt:originStats_waterworker",
        "type": "TEXT",
        "parentId": "42:235",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 118,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#626b65",
        "fillOpacity": 1,
        "content": "生命 100 · 饱食 70 · 水分 80 · 体5 力4 敏6 感6",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:240",
        "name": "txt:originPassive_waterworker",
        "type": "TEXT",
        "parentId": "42:235",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 154,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#7d6240",
        "fillOpacity": 1,
        "content": "被动 · 水站旧习：每次饮用净水额外恢复 5 点水分（35 → 40）。",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:241",
        "name": "txt:originLock_waterworker",
        "type": "TEXT",
        "parentId": "42:235",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 190,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#b07a5e",
        "fillOpacity": 1,
        "content": "未解锁：完成 D1 初流最终日后解锁",
        "fontSize": 22,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:242",
        "name": "bind:originRustrunner",
        "type": "FRAME",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 1540,
        "w": 1210,
        "h": 236,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "cornerRadius": 16,
        "layout": "none",
        "fillHex": "#101214",
        "fillOpacity": 1,
        "textStroke": "#4a4d47",
        "strokeOpacity": 0.5
      },
      {
        "id": "42:243",
        "name": "txt:originName_rustrunner",
        "type": "TEXT",
        "parentId": "42:242",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 12,
        "w": 700,
        "h": 60,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#6f7a72",
        "fillOpacity": 1,
        "content": "铁锈帮逃徒",
        "fontSize": 40,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:244",
        "name": "txt:originState_rustrunner",
        "type": "TEXT",
        "parentId": "42:242",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 730,
        "y": 20,
        "w": 452,
        "h": 44,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#a86a52",
        "fillOpacity": 1,
        "content": "未解锁",
        "fontSize": 26,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "RIGHT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:245",
        "name": "txt:originQuote_rustrunner",
        "type": "TEXT",
        "parentId": "42:242",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 76,
        "w": 1154,
        "h": 40,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#68726b",
        "fillOpacity": 1,
        "content": "「我替他们记了三年账，账本最后记到了我头上。」",
        "fontSize": 27,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:246",
        "name": "txt:originStats_rustrunner",
        "type": "TEXT",
        "parentId": "42:242",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 118,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#626b65",
        "fillOpacity": 1,
        "content": "生命 105 · 饱食 65 · 水分 60 · 体6 力6 敏5 感4",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:247",
        "name": "txt:originPassive_rustrunner",
        "type": "TEXT",
        "parentId": "42:242",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 154,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#7d6240",
        "fillOpacity": 1,
        "content": "被动 · 旧账门路：黑市购买口粮、净水、绷带、武器零件时单价 −1（最低 1）。",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:248",
        "name": "txt:originLock_rustrunner",
        "type": "TEXT",
        "parentId": "42:242",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 190,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#b07a5e",
        "fillOpacity": 1,
        "content": "未解锁：完成 D2 深井最终日后解锁",
        "fontSize": 22,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:249",
        "name": "bind:originSurveyor",
        "type": "FRAME",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 1788,
        "w": 1210,
        "h": 236,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "cornerRadius": 16,
        "layout": "none",
        "fillHex": "#101214",
        "fillOpacity": 1,
        "textStroke": "#4a4d47",
        "strokeOpacity": 0.5
      },
      {
        "id": "42:250",
        "name": "txt:originName_surveyor",
        "type": "TEXT",
        "parentId": "42:249",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 12,
        "w": 700,
        "h": 60,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#6f7a72",
        "fillOpacity": 1,
        "content": "测绘员",
        "fontSize": 40,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:251",
        "name": "txt:originState_surveyor",
        "type": "TEXT",
        "parentId": "42:249",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 730,
        "y": 20,
        "w": 452,
        "h": 44,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#a86a52",
        "fillOpacity": 1,
        "content": "未解锁",
        "fontSize": 26,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "RIGHT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:252",
        "name": "txt:originQuote_surveyor",
        "type": "TEXT",
        "parentId": "42:249",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 76,
        "w": 1154,
        "h": 40,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#68726b",
        "fillOpacity": 1,
        "content": "「旧城的每一条管廊，我都量过两遍。」",
        "fontSize": 27,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:253",
        "name": "txt:originStats_surveyor",
        "type": "TEXT",
        "parentId": "42:249",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 118,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#626b65",
        "fillOpacity": 1,
        "content": "生命 100 · 饱食 65 · 水分 70 · 体4 力4 敏6 感7",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:254",
        "name": "txt:originPassive_surveyor",
        "type": "TEXT",
        "parentId": "42:249",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 154,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#7d6240",
        "fillOpacity": 1,
        "content": "被动 · 旧测线：首次抵达每个地点时，额外标出 1 个未探明资源点的主资源类型。",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:255",
        "name": "txt:originLock_surveyor",
        "type": "TEXT",
        "parentId": "42:249",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 190,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#b07a5e",
        "fillOpacity": 1,
        "content": "未解锁：完成 D3 回廊最终日后解锁",
        "fontSize": 22,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:256",
        "name": "bind:originNightwalker",
        "type": "FRAME",
        "parentId": "4:74",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 2036,
        "w": 1210,
        "h": 236,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "cornerRadius": 16,
        "layout": "none",
        "fillHex": "#101214",
        "fillOpacity": 1,
        "textStroke": "#4a4d47",
        "strokeOpacity": 0.5
      },
      {
        "id": "42:257",
        "name": "txt:originName_nightwalker",
        "type": "TEXT",
        "parentId": "42:256",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 12,
        "w": 700,
        "h": 60,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#6f7a72",
        "fillOpacity": 1,
        "content": "长夜行者",
        "fontSize": 40,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:258",
        "name": "txt:originState_nightwalker",
        "type": "TEXT",
        "parentId": "42:256",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 730,
        "y": 20,
        "w": 452,
        "h": 44,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#a86a52",
        "fillOpacity": 1,
        "content": "未解锁",
        "fontSize": 26,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "RIGHT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:259",
        "name": "txt:originQuote_nightwalker",
        "type": "TEXT",
        "parentId": "42:256",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 76,
        "w": 1154,
        "h": 40,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#68726b",
        "fillOpacity": 1,
        "content": "「三十个夜晚，我数着潮声过来的。」",
        "fontSize": 27,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:260",
        "name": "txt:originStats_nightwalker",
        "type": "TEXT",
        "parentId": "42:256",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 118,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#626b65",
        "fillOpacity": 1,
        "content": "生命 105 · 饱食 70 · 水分 65 · 体6 力5 敏6 感4",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:261",
        "name": "txt:originPassive_nightwalker",
        "type": "TEXT",
        "parentId": "42:256",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 154,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#7d6240",
        "fillOpacity": 1,
        "content": "被动 · 熬过长夜：守夜的生命消耗由 8 降为 4；饱食、水分消耗不变。",
        "fontSize": 23,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "42:262",
        "name": "txt:originLock_nightwalker",
        "type": "TEXT",
        "parentId": "42:256",
        "screen": "screen:origin",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 28,
        "y": 190,
        "w": 1154,
        "h": 34,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#b07a5e",
        "fillOpacity": 1,
        "content": "未解锁：完成 D4 长夜最终日后解锁",
        "fontSize": 22,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      }
    ],
    "camp": [
      {
        "id": "4:92",
        "name": "screen:camp",
        "type": "FRAME",
        "parentId": null,
        "screen": "screen:camp",
        "coordSpace": "root",
        "safeArea": "content",
        "x": 0,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none"
      },
      {
        "id": "4:93",
        "name": "bg:campSky",
        "type": "FRAME",
        "parentId": "4:92",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "STRETCH",
          "v": "STRETCH"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#0e1214",
        "fillOpacity": 1
      },
      {
        "id": "4:94",
        "name": "frame:statusBar",
        "type": "FRAME",
        "parentId": "4:92",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 177,
        "w": 1290,
        "h": 220,
        "constraints": {
          "h": "STRETCH",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#121417",
        "fillOpacity": 1,
        "textStroke": "#c79c5c",
        "strokeOpacity": 0.35
      },
      {
        "id": "4:95",
        "name": "txt:dayPhase",
        "type": "TEXT",
        "parentId": "4:94",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 24,
        "w": 620,
        "h": 70,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#f0e6d2",
        "fillOpacity": 1,
        "content": "第 01 日 · 白昼",
        "fontSize": 48,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:96",
        "name": "bind:ap",
        "type": "TEXT",
        "parentId": "4:94",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 680,
        "y": 32,
        "w": 560,
        "h": 58,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8923a",
        "fillOpacity": 1,
        "content": "行动点 3 / 3",
        "fontSize": 40,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "RIGHT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:97",
        "name": "bind:vitals",
        "type": "TEXT",
        "parentId": "4:94",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 100,
        "w": 560,
        "h": 43,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "生命 100/100 · 饱食 65 · 水分 65",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:98",
        "name": "bind:resourceBar",
        "type": "TEXT",
        "parentId": "4:94",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 620,
        "y": 100,
        "w": 620,
        "h": 41,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c8c4bc",
        "fillOpacity": 1,
        "content": "废料 3 · 元件 1 · 药品 1 · 水筹 12 · 9mm 4",
        "fontSize": 28,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "RIGHT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:99",
        "name": "frame:campScene",
        "type": "FRAME",
        "parentId": "4:92",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 425,
        "w": 1290,
        "h": 1020,
        "constraints": {
          "h": "STRETCH",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "gradient": {
          "type": "GRADIENT_LINEAR",
          "transform": [
            [
              0,
              1,
              0
            ],
            [
              -1,
              0,
              1
            ]
          ],
          "stops": [
            {
              "position": 0,
              "color": "#141717",
              "alpha": 1
            },
            {
              "position": 1,
              "color": "#241c14",
              "alpha": 1
            }
          ],
          "opacity": 1
        }
      },
      {
        "id": "4:100",
        "name": "img:campScene",
        "type": "FRAME",
        "parentId": "4:99",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 180,
        "w": 1290,
        "h": 760,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none"
      },
      {
        "id": "4:101",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:100",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 480,
        "w": 1290,
        "h": 280,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#27221c",
        "fillOpacity": 1
      },
      {
        "id": "4:102",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:100",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 520,
        "w": 1290,
        "h": 0,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "textStroke": "#6b5238",
        "strokeOpacity": 1
      },
      {
        "id": "4:103",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:100",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 240,
        "y": 465,
        "w": 810,
        "h": 55,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "textStroke": "#6b5238",
        "strokeOpacity": 1
      },
      {
        "id": "4:104",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:100",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 240,
        "y": 390,
        "w": 810,
        "h": 75,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "textStroke": "#6b5238",
        "strokeOpacity": 1
      },
      {
        "id": "4:105",
        "name": "Ellipse",
        "type": "ELLIPSE",
        "parentId": "4:100",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 505,
        "y": 350,
        "w": 280,
        "h": 280,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8923a",
        "fillOpacity": 0.18
      },
      {
        "id": "4:106",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:100",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 618.234375,
        "y": 350,
        "w": 53.53125,
        "h": 170,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8923a",
        "fillOpacity": 1
      },
      {
        "id": "4:107",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:100",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 930,
        "y": 360,
        "w": 80,
        "h": 160,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#3a3026",
        "fillOpacity": 1
      },
      {
        "id": "4:108",
        "name": "Vector",
        "type": "VECTOR",
        "parentId": "4:100",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 900,
        "y": 360,
        "w": 140,
        "h": 0,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "textStroke": "#6b5238",
        "strokeOpacity": 1
      },
      {
        "id": "4:109",
        "name": "Rectangle",
        "type": "RECTANGLE",
        "parentId": "4:100",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 160,
        "y": 455,
        "w": 90,
        "h": 65,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#3a3026",
        "fillOpacity": 1
      },
      {
        "id": "4:110",
        "name": "Rectangle",
        "type": "RECTANGLE",
        "parentId": "4:100",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 1050,
        "y": 430,
        "w": 80,
        "h": 90,
        "constraints": {
          "h": "SCALE",
          "v": "SCALE"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#3a3026",
        "fillOpacity": 1
      },
      {
        "id": "4:111",
        "name": "txt:campTitle",
        "type": "TEXT",
        "parentId": "4:99",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 36,
        "w": 1290,
        "h": 90,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#f0e6d2",
        "fillOpacity": 1,
        "content": "灰峡营地",
        "fontSize": 62,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:112",
        "name": "txt:campHint",
        "type": "TEXT",
        "parentId": "4:99",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 132,
        "w": 1290,
        "h": 43,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "火还亮着。今晚还属于自己的地方。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:113",
        "name": "bind:wallStatus",
        "type": "TEXT",
        "parentId": "4:99",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 940,
        "w": 1290,
        "h": 41,
        "constraints": {
          "h": "CENTER",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "围墙 0/4 段 · 工作台 未建 · 集水器 未建 · 瞭望塔 未建",
        "fontSize": 28,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:114",
        "name": "frame:logPanel",
        "type": "FRAME",
        "parentId": "4:92",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 1470,
        "w": 1210,
        "h": 840,
        "constraints": {
          "h": "STRETCH",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#0f1214",
        "fillOpacity": 1,
        "textStroke": "#c79c5c",
        "strokeOpacity": 0.35
      },
      {
        "id": "4:115",
        "name": "txt:logTitle",
        "type": "TEXT",
        "parentId": "4:114",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 30,
        "w": 1130,
        "h": 52,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "ROVER-7 · 行动日志",
        "fontSize": 36,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:116",
        "name": "txt:log1",
        "type": "TEXT",
        "parentId": "4:114",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 110,
        "w": 1130,
        "h": 43,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "ROVER-7 重启完成。流放者 A-07，状态：存活。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:117",
        "name": "txt:log2",
        "type": "TEXT",
        "parentId": "4:114",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 190,
        "w": 1130,
        "h": 43,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "目标：撑过第 7 夜，让东岸接收站收到你的记录。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:118",
        "name": "txt:log3",
        "type": "TEXT",
        "parentId": "4:114",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 270,
        "w": 1130,
        "h": 43,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "提示：点击按钮，或输入 1–9 选择；你也可以在下方输入 status、eat、help。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:119",
        "name": "txt:log4",
        "type": "TEXT",
        "parentId": "4:114",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 40,
        "y": 350,
        "w": 1130,
        "h": 43,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c8c4bc",
        "fillOpacity": 1,
        "content": "出闸时间：烬历二百年，第七号排水闸。回城许可：无。东岸窗口：第七夜。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:120",
        "name": "frame:navBar",
        "type": "FRAME",
        "parentId": "4:92",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 2380,
        "w": 1290,
        "h": 416,
        "constraints": {
          "h": "STRETCH",
          "v": "MAX"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#0f1214",
        "fillOpacity": 1,
        "textStroke": "#c79c5c",
        "strokeOpacity": 0.4
      },
      {
        "id": "4:123",
        "name": "bind:navMap",
        "type": "INSTANCE",
        "parentId": "4:120",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 20,
        "y": 138,
        "w": 230,
        "h": 140,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "cornerRadius": 8,
        "layout": "none",
        "fillHex": "#242626",
        "fillOpacity": 1,
        "componentProperties": {
          "Label#4:6": {
            "type": "TEXT",
            "value": "地图"
          }
        },
        "mainComponentId": "4:121"
      },
      {
        "id": "4:123;4:122",
        "name": "txt:navLabel",
        "type": "TEXT",
        "parentId": "4:123",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 40,
        "w": 230,
        "h": 52,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "地图",
        "fontSize": 36,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:124",
        "name": "bind:navCamp",
        "type": "INSTANCE",
        "parentId": "4:120",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 275,
        "y": 138,
        "w": 230,
        "h": 140,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "cornerRadius": 8,
        "layout": "none",
        "fillHex": "#242626",
        "fillOpacity": 1,
        "componentProperties": {
          "Label#4:6": {
            "type": "TEXT",
            "value": "营地"
          }
        },
        "mainComponentId": "4:121"
      },
      {
        "id": "4:124;4:122",
        "name": "txt:navLabel",
        "type": "TEXT",
        "parentId": "4:124",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 40,
        "w": 230,
        "h": 52,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "营地",
        "fontSize": 36,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:125",
        "name": "bind:navBag",
        "type": "INSTANCE",
        "parentId": "4:120",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 530,
        "y": 138,
        "w": 230,
        "h": 140,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "cornerRadius": 8,
        "layout": "none",
        "fillHex": "#242626",
        "fillOpacity": 1,
        "componentProperties": {
          "Label#4:6": {
            "type": "TEXT",
            "value": "背包"
          }
        },
        "mainComponentId": "4:121"
      },
      {
        "id": "4:125;4:122",
        "name": "txt:navLabel",
        "type": "TEXT",
        "parentId": "4:125",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 40,
        "w": 230,
        "h": 52,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "背包",
        "fontSize": 36,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:126",
        "name": "bind:navLog",
        "type": "INSTANCE",
        "parentId": "4:120",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 785,
        "y": 138,
        "w": 230,
        "h": 140,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "cornerRadius": 8,
        "layout": "none",
        "fillHex": "#242626",
        "fillOpacity": 1,
        "componentProperties": {
          "Label#4:6": {
            "type": "TEXT",
            "value": "日志"
          }
        },
        "mainComponentId": "4:121"
      },
      {
        "id": "4:126;4:122",
        "name": "txt:navLabel",
        "type": "TEXT",
        "parentId": "4:126",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 40,
        "w": 230,
        "h": 52,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "日志",
        "fontSize": 36,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:127",
        "name": "bind:navSettings",
        "type": "INSTANCE",
        "parentId": "4:120",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 1040,
        "y": 138,
        "w": 230,
        "h": 140,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "cornerRadius": 8,
        "layout": "none",
        "fillHex": "#242626",
        "fillOpacity": 1,
        "componentProperties": {
          "Label#4:6": {
            "type": "TEXT",
            "value": "设置"
          }
        },
        "mainComponentId": "4:121"
      },
      {
        "id": "4:127;4:122",
        "name": "txt:navLabel",
        "type": "TEXT",
        "parentId": "4:127",
        "screen": "screen:camp",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 40,
        "w": 230,
        "h": 52,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#e8d8bc",
        "fillOpacity": 1,
        "content": "设置",
        "fontSize": 36,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      }
    ]
  },
  "overlays": {
    "briefing": [
      {
        "id": "4:59",
        "name": "overlay:briefing",
        "type": "FRAME",
        "parentId": null,
        "screen": "overlay:briefing",
        "coordSpace": "root",
        "safeArea": "content",
        "x": 1450,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "layout": "none"
      },
      {
        "id": "4:60",
        "name": "scrim:modal",
        "type": "FRAME",
        "parentId": "4:59",
        "screen": "overlay:briefing",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#050808",
        "fillOpacity": 0.82
      },
      {
        "id": "4:61",
        "name": "panel:briefing",
        "type": "FRAME",
        "parentId": "4:59",
        "screen": "overlay:briefing",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 90,
        "y": 420,
        "w": 1110,
        "h": 1880,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#171a1a",
        "fillOpacity": 1,
        "textStroke": "#c79c5c",
        "strokeOpacity": 0.6
      },
      {
        "id": "4:62",
        "name": "txt:briefingTitle",
        "type": "TEXT",
        "parentId": "4:61",
        "screen": "overlay:briefing",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 70,
        "w": 1110,
        "h": 81,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#f0e6d2",
        "fillOpacity": 1,
        "content": "生存简报",
        "fontSize": 56,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:63",
        "name": "txt:briefing1Title",
        "type": "TEXT",
        "parentId": "4:61",
        "screen": "overlay:briefing",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 70,
        "y": 210,
        "w": 970,
        "h": 55,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "01 · 白昼 · 出门，别空手回",
        "fontSize": 38,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:64",
        "name": "txt:briefing1Body",
        "type": "TEXT",
        "parentId": "4:61",
        "screen": "overlay:briefing",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 70,
        "y": 280,
        "w": 970,
        "h": 138,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#d8d2c8",
        "fillOpacity": 1,
        "content": "每天 3 点行动。灰水城断了你的配给，灰峡只认你带回来的东西。先在街区地图上挑地点；探索会消耗行动点、饱食与水分，换来废料、元件、药品与水筹。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "value": 46,
          "unit": "PIXELS"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:65",
        "name": "txt:briefing2Title",
        "type": "TEXT",
        "parentId": "4:61",
        "screen": "overlay:briefing",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 70,
        "y": 620,
        "w": 970,
        "h": 55,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "02 · 黑夜 · 把避风处变成留得住的地方",
        "fontSize": 38,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:66",
        "name": "txt:briefing2Body",
        "type": "TEXT",
        "parentId": "4:61",
        "screen": "overlay:briefing",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 70,
        "y": 690,
        "w": 970,
        "h": 92,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#d8d2c8",
        "fillOpacity": 1,
        "content": "每天 2 点行动。修墙，搭工作台、集水器或瞭望塔。你占着一处有火有水的地方，城外的夜就会来试探。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "value": 46,
          "unit": "PIXELS"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:67",
        "name": "txt:briefing3Title",
        "type": "TEXT",
        "parentId": "4:61",
        "screen": "overlay:briefing",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 70,
        "y": 1030,
        "w": 970,
        "h": 55,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "03 · 别在回执到来前倒下",
        "fontSize": 38,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:68",
        "name": "txt:briefing3Body",
        "type": "TEXT",
        "parentId": "4:61",
        "screen": "overlay:briefing",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 70,
        "y": 1100,
        "w": 970,
        "h": 92,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#d8d2c8",
        "fillOpacity": 1,
        "content": "每晚入睡都可能遭遇夜袭；前六夜守夜能避开袭击，但要拿身体去换。第七夜没有退路，撑过去，旧中继塔才会把你的信号送过灰峡。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "value": 46,
          "unit": "PIXELS"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      }
    ],
    "settings": [
      {
        "id": "4:128",
        "name": "overlay:settings",
        "type": "FRAME",
        "parentId": null,
        "screen": "overlay:settings",
        "coordSpace": "root",
        "safeArea": "content",
        "x": 1450,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "layout": "none"
      },
      {
        "id": "4:129",
        "name": "scrim:modal",
        "type": "FRAME",
        "parentId": "4:128",
        "screen": "overlay:settings",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 0,
        "w": 1290,
        "h": 2796,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#050808",
        "fillOpacity": 0.82
      },
      {
        "id": "4:130",
        "name": "panel:settings",
        "type": "FRAME",
        "parentId": "4:128",
        "screen": "overlay:settings",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 90,
        "y": 500,
        "w": 1110,
        "h": 1400,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "clipsContent": true,
        "layout": "none",
        "fillHex": "#171a1a",
        "fillOpacity": 1,
        "textStroke": "#c79c5c",
        "strokeOpacity": 0.6
      },
      {
        "id": "4:131",
        "name": "txt:settingsTitle",
        "type": "TEXT",
        "parentId": "4:130",
        "screen": "overlay:settings",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 0,
        "y": 70,
        "w": 1110,
        "h": 81,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#f0e6d2",
        "fillOpacity": 1,
        "content": "设置与协议",
        "fontSize": 56,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Bold"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "CENTER",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:132",
        "name": "txt:settingsLinks",
        "type": "TEXT",
        "parentId": "4:130",
        "screen": "overlay:settings",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 70,
        "y": 240,
        "w": 970,
        "h": 52,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#c89b5b",
        "fillOpacity": 1,
        "content": "用户协议 · 隐私政策 · 适龄提示 8+",
        "fontSize": 36,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Medium"
        },
        "lineHeight": {
          "unit": "AUTO"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      },
      {
        "id": "4:133",
        "name": "txt:settingsNotice",
        "type": "TEXT",
        "parentId": "4:130",
        "screen": "overlay:settings",
        "coordSpace": "component",
        "safeArea": "local",
        "x": 70,
        "y": 350,
        "w": 970,
        "h": 96,
        "constraints": {
          "h": "MIN",
          "v": "MIN"
        },
        "opacity": 1,
        "visible": true,
        "fillHex": "#d8d2c8",
        "fillOpacity": 1,
        "content": "实名核验与防沉迷由腾讯健康系统平台侧统一托管；本游戏不自建身份证表单。",
        "fontSize": 30,
        "fontName": {
          "family": "Noto Sans SC",
          "style": "Regular"
        },
        "lineHeight": {
          "value": 48,
          "unit": "PIXELS"
        },
        "textAlignHorizontal": "LEFT",
        "textAlignVertical": "TOP"
      }
    ]
  },
  "bindings": {
    "bind:startBtn": {
      "id": "4:56",
      "screen": "screen:start",
      "type": "INSTANCE"
    },
    "bind:originConfirmBtn": {
      "id": "6:1",
      "screen": "screen:origin",
      "type": "INSTANCE"
    },
    "bind:originScavenger": {
      "id": "42:214",
      "screen": "screen:origin",
      "type": "FRAME"
    },
    "bind:originDeserter": {
      "id": "42:221",
      "screen": "screen:origin",
      "type": "FRAME"
    },
    "bind:originDoctor": {
      "id": "42:228",
      "screen": "screen:origin",
      "type": "FRAME"
    },
    "bind:originWaterworker": {
      "id": "42:235",
      "screen": "screen:origin",
      "type": "FRAME"
    },
    "bind:originRustrunner": {
      "id": "42:242",
      "screen": "screen:origin",
      "type": "FRAME"
    },
    "bind:originSurveyor": {
      "id": "42:249",
      "screen": "screen:origin",
      "type": "FRAME"
    },
    "bind:originNightwalker": {
      "id": "42:256",
      "screen": "screen:origin",
      "type": "FRAME"
    },
    "bind:ap": {
      "id": "4:96",
      "screen": "screen:camp",
      "type": "TEXT"
    },
    "bind:vitals": {
      "id": "4:97",
      "screen": "screen:camp",
      "type": "TEXT"
    },
    "bind:resourceBar": {
      "id": "4:98",
      "screen": "screen:camp",
      "type": "TEXT"
    },
    "bind:wallStatus": {
      "id": "4:113",
      "screen": "screen:camp",
      "type": "TEXT"
    },
    "bind:navMap": {
      "id": "4:123",
      "screen": "screen:camp",
      "type": "INSTANCE"
    },
    "bind:navCamp": {
      "id": "4:124",
      "screen": "screen:camp",
      "type": "INSTANCE"
    },
    "bind:navBag": {
      "id": "4:125",
      "screen": "screen:camp",
      "type": "INSTANCE"
    },
    "bind:navLog": {
      "id": "4:126",
      "screen": "screen:camp",
      "type": "INSTANCE"
    },
    "bind:navSettings": {
      "id": "4:127",
      "screen": "screen:camp",
      "type": "INSTANCE"
    }
  },
  "frames": {
    "frame:progressCard": {
      "id": "4:17",
      "screen": "screen:loading",
      "type": "FRAME"
    },
    "frame:progressBarBg": {
      "id": "4:19",
      "screen": "screen:loading",
      "type": "FRAME"
    },
    "frame:progressBarFill": {
      "id": "4:20",
      "screen": "screen:loading",
      "type": "FRAME"
    },
    "frame:healthAdvice": {
      "id": "4:25",
      "screen": "screen:loading",
      "type": "FRAME"
    },
    "frame:statusBar": {
      "id": "4:94",
      "screen": "screen:camp",
      "type": "FRAME"
    },
    "frame:campScene": {
      "id": "4:99",
      "screen": "screen:camp",
      "type": "FRAME"
    },
    "frame:logPanel": {
      "id": "4:114",
      "screen": "screen:camp",
      "type": "FRAME"
    },
    "frame:navBar": {
      "id": "4:120",
      "screen": "screen:camp",
      "type": "FRAME"
    }
  }
};
