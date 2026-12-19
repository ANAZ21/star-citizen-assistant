/* 概念船补充资料：外形尺寸、乘员与当前借船（loaner）。
   来源：Star Citizen Wiki vehicles API（api.star-citizen.wiki/api/vehicles/<slug>，Alpha 4.10.3-LIVE 快照）；
   外形尺寸已按 RSI 官方 Ship Matrix（2026-12-19 取数）核对，Javelin 补入官方尺寸 475×210×85 m。
   仅补入 API 已有字段；不包含速度、护盾、DPS 等尚未实装的数值。
   Liberator 在 4.10.3 的 API 中已是 flight-ready，站内状态已在 data-ships-cn.js 同步，不列入本文件。 */
window.SC_SHIP_CONCEPTS = {
  "merchantman": {
    "dim": {
      "length": 160,
      "width": 160,
      "height": 65
    },
    "crew": {
      "min": 4,
      "max": 8
    },
    "loaner": [
      {
        "id": "hull-c",
        "name": "Hull C"
      },
      {
        "id": "defender",
        "name": "Defender"
      },
      {
        "id": "c2-hercules",
        "name": "Hercules C2"
      }
    ],
    "source": "Star Citizen Wiki vehicles API（merchantman，Alpha 4.10.3 快照）"
  },
  "odyssey": {
    "dim": {
      "length": 140,
      "width": 90,
      "height": 35
    },
    "crew": {
      "min": 1,
      "max": 6
    },
    "loaner": [
      {
        "id": "carrack",
        "name": "Carrack"
      },
      {
        "id": "reliant-kore",
        "name": "Reliant Kore"
      }
    ],
    "source": "Star Citizen Wiki vehicles API（odyssey，Alpha 4.10.3 快照）"
  },
  "orion": {
    "dim": {
      "length": 170,
      "width": 50,
      "height": 50
    },
    "crew": {
      "min": 4,
      "max": 7
    },
    "loaner": [
      {
        "id": "mole",
        "name": "MOLE"
      }
    ],
    "source": "Star Citizen Wiki vehicles API（orion，Alpha 4.10.3 快照）"
  },
  "crucible": {
    "dim": {
      "length": 90,
      "width": 50,
      "height": 20
    },
    "crew": {
      "min": 3,
      "max": 8
    },
    "loaner": [],
    "source": "Star Citizen Wiki vehicles API（crucible，Alpha 4.10.3 快照）"
  },
  "vulcan": {
    "dim": {
      "length": 38.5,
      "width": 16.5,
      "height": 10
    },
    "crew": {
      "min": 1,
      "max": 3
    },
    "loaner": [
      {
        "id": "starfarer",
        "name": "Starfarer"
      }
    ],
    "source": "Star Citizen Wiki vehicles API（vulcan，Alpha 4.10.3 快照）"
  },
  "nautilus": {
    "dim": {
      "length": 125,
      "width": 72,
      "height": 21.6
    },
    "crew": {
      "min": 4,
      "max": 8
    },
    "loaner": [
      {
        "id": "avenger-titan",
        "name": "Avenger Titan"
      },
      {
        "id": "polaris",
        "name": "Polaris"
      }
    ],
    "source": "Star Citizen Wiki vehicles API（nautilus，Alpha 4.10.3 快照）"
  },
  "genesis": {
    "dim": {
      "length": 85,
      "width": 80,
      "height": 25
    },
    "crew": {
      "min": 2,
      "max": 8
    },
    "loaner": [
      {
        "id": "c2-hercules",
        "name": "Hercules C2"
      }
    ],
    "source": "Star Citizen Wiki vehicles API（genesis，Alpha 4.10.3 快照）"
  },
  "javelin": {
    "crew": {
      "min": 1,
      "max": 15
    },
    "loaner": [
      {
        "id": "idris-p",
        "name": "Idris-P"
      },
      {
        "id": "mpuv-cargo",
        "name": "MPUV Cargo"
      }
    ],
    "source": "Star Citizen Wiki vehicles API（aegs-javelin，Alpha 4.10.3 快照）",
    "dim": {
      "length": 475,
      "width": 210,
      "height": 85
    }
  },
  "kraken": {
    "dim": {
      "length": 270,
      "width": 104,
      "height": 64
    },
    "crew": {
      "min": 0,
      "max": 10
    },
    "loaner": [
      {
        "id": "polaris",
        "name": "Polaris"
      },
      {
        "id": "ironclad-assault",
        "name": "Ironclad Assault"
      },
      {
        "id": "buccaneer",
        "name": "Buccaneer"
      }
    ],
    "source": "Star Citizen Wiki vehicles API（kraken，Alpha 4.10.3 快照）"
  }
};
