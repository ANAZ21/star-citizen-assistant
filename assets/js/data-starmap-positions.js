/* =========================================================
   星系内天体与站点的星图位置（游戏内 starmap 坐标）
   ---------------------------------------------------------
   来源：StarcitizenWiki/scunpacked-data 的 starmap_positions.json
   （commit 1ee423cdec，2026-12-08，游戏版本 4.10.3-LIVE.13165946；2026-12-18 抓取）。
   单位：AU（以 Stanton 的 Hurston 12,850,457,093 星图单位 = 0.86 AU 校准，仅相对比例有意义）。
   坐标轴：x / y 为星图平面，z 为高度，原点为恒星。

   字段说明：
     { x, y, z }                     游戏星图绝对坐标
     { host, angle, dist }           与母星几乎重合的卫星：host 为母体地点 id；
                                     angle 为卫星相对母体的真实方位角（度）；dist 为真实相对距离（AU）
     { host, angle, dock: true }     紧贴母体的空间站（同步轨道/拉格朗日点站）：按真实相对方位贴母体外缘
     pair: <stationId>               跳跃点与其星门站真实坐标相同；运行时把跳跃点稍作错开以便点击
     twin: <stationId>               与其他星门站同一真实坐标（Magnus Gateway 与 Nyx Gateway 在数据中同位）
   说明：
     - Delamar 在 starmap_positions 中没有独立的 Planet 记录；Levski 位于 Delamar 上，
       采用同一坐标（约 1.004 AU、-130°）。
     - Fairo 取 starmap 的 Moon: Fairo（绕 Pyro V），相对方位与距离来自真实坐标差。
     - 不再使用 celestial-objects 的 longitude 字段（该字段不是游戏内星图方位）。
     - Alpha 5.0.0（2026-12-18）开放 Nyx I；星图坐标沿用本文件（5.0 未发布新的 starmap 位置数据），
       Nyx I 已由背景天体转为正式行星地点（见 data-nyx.js 与 systems.js），Nyx II、III 仍未开放。
   ========================================================= */
window.SC_STARMAP_POSITIONS = {
  "source": "StarcitizenWiki/scunpacked-data starmap_positions.json (commit 1ee423c, 4.10.3-LIVE.13165946)",
  "fetched": "2026-12-18",
  "unit": "AU (calibrated: Hurston starmap distance 0.86 AU)",
  "systems": {
    "stanton": {
      "locations": {
        "hurston": {
          "x": 0.86,
          "y": 0,
          "z": 0
        },
        "crusader": {
          "x": -1.269019,
          "y": -0.178349,
          "z": 0
        },
        "arccorp": {
          "x": 1.243955,
          "y": -1.482488,
          "z": 0
        },
        "microtech": {
          "x": 1.503246,
          "y": 2.488607,
          "z": 0
        },
        "arial": {
          "host": "hurston",
          "angle": -36.7,
          "dist": 0.003524
        },
        "aberdeen": {
          "host": "hurston",
          "angle": 36.5,
          "dist": 0.004605
        },
        "magda": {
          "host": "hurston",
          "angle": -127.8,
          "dist": 0.006307
        },
        "ita": {
          "host": "hurston",
          "angle": 100,
          "dist": 0.007809
        },
        "cellin": {
          "host": "crusader",
          "angle": -120,
          "dist": 0.003404
        },
        "daymar": {
          "host": "crusader",
          "angle": 60,
          "dist": 0.004235
        },
        "yela": {
          "host": "crusader",
          "angle": 140,
          "dist": 0.005306
        },
        "lyria": {
          "host": "arccorp",
          "angle": 14.6,
          "dist": 0.008019
        },
        "wala": {
          "host": "arccorp",
          "angle": 143.9,
          "dist": 0.01722
        },
        "calliope": {
          "host": "microtech",
          "angle": -165.1,
          "dist": 0.004412
        },
        "clio": {
          "host": "microtech",
          "angle": -81.2,
          "dist": 0.006415
        },
        "euterpe": {
          "host": "microtech",
          "angle": -76,
          "dist": 0.007215
        },
        "everus": {
          "host": "hurston",
          "angle": -119.3,
          "dock": true
        },
        "seraphim": {
          "host": "crusader",
          "angle": -13.3,
          "dock": true
        },
        "baijini": {
          "host": "arccorp",
          "angle": -157.4,
          "dock": true
        },
        "tressler": {
          "host": "microtech",
          "angle": -135.8,
          "dock": true
        },
        "grim-hex": {
          "host": "yela",
          "angle": 146,
          "dock": true
        },
        "kareah": {
          "host": "cellin",
          "angle": -88.4,
          "dock": true
        },
        "pyro-gateway": {
          "x": 0.221548,
          "y": -1.872484,
          "z": -0.179108
        },
        "stanton-pyro-jump": {
          "x": 0.221548,
          "y": -1.872484,
          "z": -0.179108,
          "pair": "pyro-gateway"
        },
        "terra-gateway": {
          "x": 3.421017,
          "y": -0.352687,
          "z": -0.290419
        },
        "stanton-terra-jump": {
          "x": 3.421017,
          "y": -0.352687,
          "z": -0.290419,
          "pair": "terra-gateway"
        },
        "nyx-gateway": {
          "x": -4.168291,
          "y": 1.570538,
          "z": 1.351751
        },
        "stanton-nyx-jump": {
          "x": -4.168291,
          "y": 1.570538,
          "z": 1.351751,
          "pair": "nyx-gateway"
        },
        "magnus-gateway": {
          "x": -4.168294,
          "y": 1.570539,
          "z": 1.351751,
          "twin": "nyx-gateway"
        }
      },
      "maxRadiusAU": 4.654943,
      "locationCount": 29
    },
    "pyro": {
      "locations": {
        "pyro-i": {
          "x": 0.115111,
          "y": -0.541545,
          "z": 0
        },
        "monox": {
          "x": 0.615592,
          "y": 0.355415,
          "z": 0
        },
        "bloom": {
          "x": -0.595675,
          "y": -1.031771,
          "z": 0
        },
        "fuego": {
          "x": 2.829888,
          "y": -0.498888,
          "z": 0
        },
        "terminus": {
          "x": -3.502553,
          "y": -2.93917,
          "z": 0
        },
        "fairo": {
          "host": "fuego",
          "angle": -20.5,
          "dist": 0.008418,
          "captured": true
        },
        "ruin": {
          "host": "terminus",
          "angle": 136.2,
          "dock": true
        },
        "orbituary": {
          "host": "bloom",
          "angle": -62.1,
          "dock": true
        },
        "starlight": {
          "host": "bloom",
          "angle": 50.9,
          "dock": true
        },
        "gaslight": {
          "host": "fuego",
          "angle": -9.9,
          "dock": true
        },
        "checkmate": {
          "x": 0.122695,
          "y": 0.698318,
          "z": 0.000172
        },
        "patch-city": {
          "x": 0.765961,
          "y": 0.911657,
          "z": 0.000184
        },
        "rats-nest": {
          "x": 0.249802,
          "y": -2.86212,
          "z": 0.001239
        },
        "rods-fuel": {
          "x": 0.98139,
          "y": 2.69961,
          "z": -0.000637
        },
        "endgame": {
          "x": 3.232197,
          "y": 3.231877,
          "z": 0.000183
        },
        "megumi-refueling": {
          "x": -3.95824,
          "y": 2.285144,
          "z": 0.00085
        },
        "dudley-daughters": {
          "x": 1.562171,
          "y": -4.298238,
          "z": -0.00072
        },
        "stanton-gateway-pyro": {
          "x": -2.516948,
          "y": 2.505338,
          "z": 0
        },
        "pyro-jump": {
          "x": -2.516948,
          "y": 2.505338,
          "z": 0,
          "pair": "stanton-gateway-pyro"
        },
        "nyx-gateway-pyro": {
          "x": 2.208079,
          "y": -2.553255,
          "z": 0
        },
        "pyro-nyx-jump": {
          "x": 2.208079,
          "y": -2.553255,
          "z": 0,
          "pair": "nyx-gateway-pyro"
        }
      },
      "maxRadiusAU": 4.573317,
      "locationCount": 21
    },
    "nyx": {
      "locations": {
        "nyx-i": {
          "x": 0.434682,
          "y": -0.250964,
          "z": 0
        },
        "nyx-ii": {
          "x": -0.240337,
          "y": 0.660321,
          "z": 0
        },
        "nyx-iii": {
          "x": -1.948128,
          "y": -1.634673,
          "z": 0
        },
        "delamar": {
          "x": -0.645256,
          "y": -0.769002,
          "z": -0.000006
        },
        "pyro-gateway-nyx": {
          "x": -0.803087,
          "y": 1.390981,
          "z": -0.000003
        },
        "nyx-pyro-jump": {
          "x": -0.803087,
          "y": 1.390981,
          "z": -0.000003,
          "pair": "pyro-gateway-nyx"
        },
        "stanton-gateway-nyx": {
          "x": -0.903465,
          "y": -1.564857,
          "z": -0.000002
        },
        "nyx-stanton-jump": {
          "x": -0.903465,
          "y": -1.564857,
          "z": -0.000002,
          "pair": "stanton-gateway-nyx"
        }
      },
      "maxRadiusAU": 2.5431,
      "locationCount": 8
    }
  }
};
