{
	"patcher": {
		"fileversion": 1,
		"appversion": {
			"major": 8,
			"minor": 6,
			"revision": 0,
			"architecture": "x64",
			"modernui": 1
		},
		"classnamespace": "box",
		"rect": [
			80.0,
			80.0,
			760.0,
			560.0
		],
		"openinpresentation": 1,
		"default_fontsize": 10.0,
		"default_fontface": 0,
		"default_fontname": "Arial Bold",
		"gridonopen": 1,
		"gridsize": [
			8.0,
			8.0
		],
		"boxes": [
			{
				"box": {
					"id": "title",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						10,
						120,
						20
					],
					"text": "STAFFLINE",
					"presentation": 1,
					"presentation_rect": [
						6,
						4,
						120,
						18
					],
					"fontsize": 12.0,
					"fontface": 1
				}
			},
			{
				"box": {
					"id": "chlabel",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						40,
						110,
						20
					],
					"text": "Instrument channel",
					"presentation": 1,
					"presentation_rect": [
						6,
						26,
						110,
						18
					]
				}
			},
			{
				"box": {
					"id": "channel",
					"maxclass": "live.numbox",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						140,
						40,
						44,
						15
					],
					"outlettype": [
						"",
						"float"
					],
					"presentation": 1,
					"presentation_rect": [
						118,
						27,
						40,
						15
					],
					"parameter_enable": 1,
					"varname": "Channel",
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Channel",
							"parameter_shortname": "Ch",
							"parameter_type": 1,
							"parameter_mmin": 1.0,
							"parameter_mmax": 16.0,
							"parameter_initial": [
								1
							],
							"parameter_initial_enable": 1,
							"parameter_unitstyle": 0
						}
					}
				}
			},
			{
				"box": {
					"id": "thrulabel",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						64,
						130,
						20
					],
					"text": "Pass track MIDI through",
					"presentation": 1,
					"presentation_rect": [
						26,
						46,
						150,
						18
					]
				}
			},
			{
				"box": {
					"id": "thru",
					"maxclass": "live.toggle",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						140,
						64,
						15,
						15
					],
					"outlettype": [
						""
					],
					"presentation": 1,
					"presentation_rect": [
						8,
						48,
						14,
						14
					],
					"parameter_enable": 1,
					"varname": "Thru",
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "Thru",
							"parameter_shortname": "Thru",
							"parameter_type": 2,
							"parameter_mmax": 1.0,
							"parameter_enum": [
								"off",
								"on"
							],
							"parameter_initial": [
								1
							],
							"parameter_initial_enable": 1
						}
					}
				}
			},
			{
				"box": {
					"id": "display",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						420,
						420,
						260,
						34
					],
					"text": "Ch 1",
					"presentation": 1,
					"presentation_rect": [
						6,
						68,
						200,
						46
					],
					"linecount": 3
				}
			},
			{
				"box": {
					"id": "netstatus",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						420,
						470,
						260,
						20
					],
					"text": "starting…",
					"presentation": 1,
					"presentation_rect": [
						6,
						118,
						200,
						30
					],
					"linecount": 2,
					"textcolor": [
						0.6,
						0.6,
						0.6,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "thisdevice",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 3,
					"patching_rect": [
						220,
						10,
						90,
						22
					],
					"text": "live.thisdevice",
					"outlettype": [
						"bang",
						"int",
						"int"
					]
				}
			},
			{
				"box": {
					"id": "initT",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 3,
					"patching_rect": [
						220,
						40,
						60,
						22
					],
					"text": "t b b b",
					"outlettype": [
						"bang",
						"bang",
						"bang"
					]
				}
			},
			{
				"box": {
					"id": "hello",
					"maxclass": "message",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						300,
						70,
						40,
						22
					],
					"text": "hello",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "setch",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						140,
						100,
						110,
						22
					],
					"text": "prepend setchannel",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "midiin",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						20,
						140,
						50,
						22
					],
					"text": "midiin",
					"outlettype": [
						"int"
					]
				}
			},
			{
				"box": {
					"id": "gate",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						20,
						200,
						60,
						22
					],
					"text": "gate 1 1",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "midiout",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						420,
						55,
						22
					],
					"text": "midiout"
				}
			},
			{
				"box": {
					"id": "midiparse",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 8,
					"patching_rect": [
						100,
						170,
						120,
						22
					],
					"text": "midiparse",
					"outlettype": [
						"",
						"",
						"",
						"",
						"",
						"",
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "notein",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						100,
						200,
						90,
						22
					],
					"text": "prepend notein",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "metro",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 1,
					"patching_rect": [
						300,
						120,
						110,
						22
					],
					"text": "metro 1 @active 1",
					"outlettype": [
						"bang"
					]
				}
			},
			{
				"box": {
					"id": "transport",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 9,
					"patching_rect": [
						300,
						150,
						300,
						22
					],
					"text": "transport",
					"outlettype": [
						"int",
						"int",
						"float",
						"float",
						"float",
						"",
						"int",
						"int",
						"float"
					]
				}
			},
			{
				"box": {
					"id": "pack",
					"maxclass": "newobj",
					"numinlets": 9,
					"numoutlets": 1,
					"patching_rect": [
						300,
						190,
						300,
						22
					],
					"text": "pack 0 0 0. 0 0. 0 0 0 0.",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "preT",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						300,
						220,
						110,
						22
					],
					"text": "prepend transport",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "player",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 4,
					"patching_rect": [
						100,
						300,
						300,
						22
					],
					"text": "js staffline-player.js",
					"outlettype": [
						"",
						"",
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "midiformat",
					"maxclass": "newobj",
					"numinlets": 7,
					"numoutlets": 2,
					"patching_rect": [
						100,
						360,
						100,
						22
					],
					"text": "midiformat",
					"outlettype": [
						"int",
						""
					]
				}
			},
			{
				"box": {
					"id": "sendOut",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						240,
						360,
						100,
						22
					],
					"text": "s staffline_out"
				}
			},
			{
				"box": {
					"id": "recvOut",
					"maxclass": "newobj",
					"numinlets": 0,
					"numoutlets": 1,
					"patching_rect": [
						460,
						250,
						100,
						22
					],
					"text": "r staffline_out",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "node",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"patching_rect": [
						420,
						300,
						260,
						22
					],
					"text": "node.script staffline-server.js @autostart 1",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "route",
					"maxclass": "newobj",
					"numinlets": 2,
					"numoutlets": 2,
					"patching_rect": [
						420,
						340,
						90,
						22
					],
					"text": "route status",
					"outlettype": [
						"",
						""
					]
				}
			},
			{
				"box": {
					"id": "preSet",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"patching_rect": [
						420,
						380,
						80,
						22
					],
					"text": "prepend set",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "sendScore",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						540,
						380,
						110,
						22
					],
					"text": "s staffline_score"
				}
			},
			{
				"box": {
					"id": "recvScore",
					"maxclass": "newobj",
					"numinlets": 0,
					"numoutlets": 1,
					"patching_rect": [
						100,
						260,
						110,
						22
					],
					"text": "r staffline_score",
					"outlettype": [
						""
					]
				}
			},
			{
				"box": {
					"id": "about",
					"maxclass": "comment",
					"numinlets": 1,
					"numoutlets": 0,
					"patching_rect": [
						20,
						500,
						600,
						34
					],
					"text": "Staffline link: plays the Staffline instrument on the chosen channel in time with Live, and sends this track's notes to Staffline while recording. Keep the .js files next to this device.",
					"linecount": 2
				}
			}
		],
		"lines": [
			{
				"patchline": {
					"source": [
						"thisdevice",
						0
					],
					"destination": [
						"initT",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"initT",
						2
					],
					"destination": [
						"channel",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"initT",
						1
					],
					"destination": [
						"thru",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"initT",
						0
					],
					"destination": [
						"hello",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"channel",
						0
					],
					"destination": [
						"setch",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"thru",
						0
					],
					"destination": [
						"gate",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"midiin",
						0
					],
					"destination": [
						"gate",
						1
					]
				}
			},
			{
				"patchline": {
					"source": [
						"gate",
						0
					],
					"destination": [
						"midiout",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"midiin",
						0
					],
					"destination": [
						"midiparse",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"midiparse",
						0
					],
					"destination": [
						"notein",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"metro",
						0
					],
					"destination": [
						"transport",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"transport",
						0
					],
					"destination": [
						"pack",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"transport",
						1
					],
					"destination": [
						"pack",
						1
					]
				}
			},
			{
				"patchline": {
					"source": [
						"transport",
						2
					],
					"destination": [
						"pack",
						2
					]
				}
			},
			{
				"patchline": {
					"source": [
						"transport",
						3
					],
					"destination": [
						"pack",
						3
					]
				}
			},
			{
				"patchline": {
					"source": [
						"transport",
						4
					],
					"destination": [
						"pack",
						4
					]
				}
			},
			{
				"patchline": {
					"source": [
						"transport",
						5
					],
					"destination": [
						"pack",
						5
					]
				}
			},
			{
				"patchline": {
					"source": [
						"transport",
						6
					],
					"destination": [
						"pack",
						6
					]
				}
			},
			{
				"patchline": {
					"source": [
						"transport",
						7
					],
					"destination": [
						"pack",
						7
					]
				}
			},
			{
				"patchline": {
					"source": [
						"transport",
						8
					],
					"destination": [
						"pack",
						8
					]
				}
			},
			{
				"patchline": {
					"source": [
						"pack",
						0
					],
					"destination": [
						"preT",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"setch",
						0
					],
					"destination": [
						"player",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"notein",
						0
					],
					"destination": [
						"player",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"preT",
						0
					],
					"destination": [
						"player",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"player",
						0
					],
					"destination": [
						"midiformat",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"midiformat",
						0
					],
					"destination": [
						"midiout",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"player",
						3
					],
					"destination": [
						"display",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"player",
						2
					],
					"destination": [
						"sendOut",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"hello",
						0
					],
					"destination": [
						"sendOut",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"player",
						1
					],
					"destination": [
						"node",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"recvOut",
						0
					],
					"destination": [
						"node",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"node",
						0
					],
					"destination": [
						"route",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"route",
						0
					],
					"destination": [
						"preSet",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"preSet",
						0
					],
					"destination": [
						"netstatus",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"route",
						1
					],
					"destination": [
						"sendScore",
						0
					]
				}
			},
			{
				"patchline": {
					"source": [
						"recvScore",
						0
					],
					"destination": [
						"player",
						0
					]
				}
			}
		],
		"dependency_cache": [
			{
				"name": "staffline-player.js",
				"bootpath": ".",
				"type": "TEXT",
				"implicit": 1
			},
			{
				"name": "staffline-server.js",
				"bootpath": ".",
				"type": "TEXT",
				"implicit": 1
			}
		],
		"latency": 0,
		"is_mpe": 0,
		"minimum_live_version": "",
		"minimum_max_version": "",
		"platform_compatibility": 0,
		"autosave": 0,
		"amxdtype": 1835887981,
		"devicewidth": 216.0,
		"description": "Links a Live track to the Staffline notation editor.",
		"digest": "Staffline link",
		"tags": "notation"
	}
}
