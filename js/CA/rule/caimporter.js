'use strict'

/**************************************************************************
Copyright (C) Chicken Katsu 2013-2026
This code is protected by copyright under the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

// ###############################################################################
// # Binary
// ###############################################################################

class cCARuleBinaryExporterV1 {
	/**
	 * exports the rule for a particular state
	 *
	 * @static
	 * @param {*} poRule
	 * @param {*} piState
	 * @returns {string}
	 */

	static export (poRule, piState) {
		cDebug.enter()
		if (!cCommon.obj_is(
			poRule,
			'cCARule'
		))
			throw new eCAException('export requires cCARule')

		let sOut = ''
		if (piState > poRule.stateRules.length)
			throw new eCAException('invalid state requested')

		for (let i = 1; i <= CACONSTS.MAX_INPUTS; i++)
			sOut = sOut + poRule.get_rule_output(
				piState,
				i
			)

		sOut = CACONSTS.CARB_V1_PREFIX + sOut
		cDebug.leave()

		return sOut

		// TODO: Add a versioned signature to the CA1 binary format and update the
		// import/export paths to recognize it. This will be needed if CARBs are
		// extended with per-pattern data such as state transitions, boredom, or
		// interactions with other cells.
	}
}

// ###############################################################################
/**
 *
 * @class cCARuleBinaryImporterV1
 */
class cCARuleBinaryImporterV1 {
	/**
	 *
	 * @static
	 * @param {*} psInput
	 * @returns {*}
	 */
	static makeRule (psBinaryInput) {
		cDebug.enter()

		if (typeof psBinaryInput !== 'string')
			throw new eCAException('binary input must be a string')

		if (!psBinaryInput.startsWith(CACONSTS.CARB_V1_PREFIX))
			throw new eCAException('binary input has an invalid or missing CARB v1 prefix')

		const sBits = psBinaryInput.slice(CACONSTS.CARB_V1_PREFIX.length)
		if (sBits.length !== CACONSTS.MAX_INPUTS)
			throw new eCAException(`incorrect length binary input: ${psBinaryInput.length} should be ${CACONSTS.V1_LEN}`)

		if (!/^[01]+$/.test(sBits))
			throw new eCAException('binary input must contain only 0 and 1 after the prefix')

		// create the rule
		const oRule = new cCARule()
		oRule.neighbour_type = CA_NEIGHBOURS.eightway
		oRule.has_state_transitions = false
		for (let i = 1; i <= CACONSTS.MAX_INPUTS; i++) {
			const ch = sBits.charAt(i - 1)
			oRule.set_output(
				CA_STATES.default_state,
				i,
				parseInt(
					ch,
					10
				)
			)
		}

		cDebug.leave()
		return oRule
	}
}

// ###############################################################################
// # Base64
// ###############################################################################
class cCARuleRepeatBase64Importer {
	/**
	 *
	 * @static
	 * @param {*} psShort
	 * @returns {*}
	 */
	static makeRule (psShort) {
		cDebug.enter()

		let sInput = psShort.trim()
		if (sInput.length == 0)
			throw new eCAException('no input provided.')

		// Accept a full prefixed CARB rule as well as an unprefixed repeat fragment.
		if (sInput.startsWith(CACONSTS.CARB_V1_PREFIX))
			sInput = sInput.slice(CACONSTS.CARB_V1_PREFIX.length)
		if (sInput.length == 0)
			throw new eCAException('no Base64 payload provided.')

		if (!cConverterEncodings.isBase64(sInput))
			throw new eCAException('input must be base64 string')

		const iRepeat = Math.floor(CACONSTS.BASE64_LENGTH / sInput.length)
		let s64 = sInput.repeat(iRepeat)
		const iRemain = CACONSTS.BASE64_LENGTH - s64.length
		s64 = s64 + sInput.slice(
			0,
			iRemain
		)
		if (s64.length < CACONSTS.BASE64_LENGTH)
			throw new eCAException(`base64 not long enough, must be ${CACONSTS.BASE64_LENGTH} chars`)

		const sBin = cSimpleBase64.toBinary(
			s64,
			CACONSTS.MAX_INPUTS
		)
		const oRule = cCARuleBinaryImporterV1.makeRule(CACONSTS.CARB_V1_PREFIX + sBin)

		cDebug.leave()
		return oRule
	}
}

// ###############################################################################
/**
 *
 * @class cCARuleBase64ExporterV1
 */
class cCARuleBase64ExporterV1 {
	//* ****************************************************************************
	/**
	 *
	 * @static
	 * @param {*} poRule
	 * @param {*} piState
	 * @returns {*}
	 */
	static export (poRule, piState) {
		cDebug.enter()

		if (!cCommon.obj_is(
			poRule,
			'cCARule'
		))
			throw new eCAException('export requires cCARule')

		if (piState > poRule.stateRules.length)
			throw new eCAException('invalid state requested')

		// for consistency build upon the existing binary export
		const sCarb = cCARuleBinaryExporterV1.export(
			poRule,
			piState
		)

		if (!sCarb.startsWith(CACONSTS.CARB_V1_PREFIX))
			throw new eCAException('binary export is missing the CARB v1 prefix')

		// The existing Base64 rule format encodes only the 511 rule bits.
		const sBin = sCarb.slice(CACONSTS.CARB_V1_PREFIX.length)
		const s64 = cSimpleBase64.toBase64(sBin) // encode the 511 rule bits
		if (s64.length !== CACONSTS.BASE64_LENGTH)
			throw new eCAException('generated base64 payload is the wrong length')
		const sOut = CACONSTS.CARB_V1_PREFIX + s64

		cDebug.leave()
		return sOut
	}
}

// ###############################################################################
/**
 *
 * @class cCARuleBase64ImporterV1
 */
class cCARuleBase64ImporterV1 {
	/**
	 *
	 * @static
	 * @param {*} ps64
	 * @returns {*}
	 */
	static makeRule (ps64) {
		cDebug.enter()

		if (typeof ps64 !== 'string')
			throw new eCAException('base64 rule input must be a string')

		if (ps64.length > CACONSTS.CARB_V1_BASE64_LENGTH)
			throw new eCAException(`base64 rule is too long: ${ps64.length} characters; expected at most ${CACONSTS.CARB_V1_BASE64_LENGTH}`)

		if (!ps64.startsWith(CACONSTS.CARB_V1_PREFIX))
			throw new eCAException('base64 rule has an invalid or missing prefix')

		const s64 = ps64.slice(CACONSTS.CARB_V1_PREFIX.length)
		if (s64.length !== CACONSTS.BASE64_LENGTH)
			throw new eCAException(`incorrect Base64 payload length: ${s64.length} should be ${CACONSTS.BASE64_LENGTH}`)

		if (!cConverterEncodings.isBase64(s64))
			throw new eCAException('input must contain a Base64 payload')

		const sBin = cSimpleBase64.toBinary(
			s64,
			CACONSTS.MAX_INPUTS
		)
		const oRule = cCARuleBinaryImporterV1.makeRule(CACONSTS.CARB_V1_PREFIX + sBin)

		cDebug.leave()
		return oRule
	}
}

// ###############################################################################
// # Json
// ###############################################################################
/**
 *
 *
 * @class cCAExportedState

 */
class cCAExportedState {
	state = null
	rule = null
	state_transitions = null

	constructor (piState) {
		this.state = piState
	}
}

/**
 *
 *
 * @class cCAExportedRule

 */
class cCAExportedRule {
	version = 1.0
	neighbour_type = null
	boredom_count = null
	states = []

	/**
	 * checks whether an object is an exported object
	 \*	 * @static
	 * @param {*} poObj
	 * @returns {boolean}
	 */
	static is_valid_obj (poObj) {
		if (!poObj.version)
			throw new Error('no version')

		if (!poObj.neighbour_type)
			throw new Error('no neighbour_type')

		if (!poObj.states)
			throw new Error('no states')

		if (poObj.version !== 1)
			throw new Error('incompatible version')

		if (poObj.states.length !== 1)
			throw new Error('unsupported number of states')

		return true
	}
}

/**
 *
 *
 * @class cCARuleObjExporter

 */

class cCARuleObjExporter {
	/**
	 *
	 * @static
	 * @param {cCARule} poRule
	 * @returns {cCAExportedRule}
	 */
	static export (poRule) {
		cDebug.enter()

		if (!cCommon.obj_is(
			poRule,
			'cCARule'
		))
			throw new eCAException('export requires cCARule')

		const oExport = new cCAExportedRule()
		oExport.neighbour_type = poRule.neighbour_type
		for (let iState = 1; iState <= poRule.stateRules.length; iState++) {
			const oState = new cCAExportedState(iState)
			oState.rule = cCARuleBase64ExporterV1.export(
				poRule,
				iState
			)
			oExport.states.push(oState)
		}

		oExport.boredom_count = poRule.boredom_count

		cDebug.leave()
		return oExport
	}
}

/**
 *
 *
 * @class cCARuleObjImporter

 */

class cCARuleObjImporter {
	/**
	 *
	 * @static
	 * @param {cCAExportedRule} poObj
	 * @returns {*}
	 */
	static makeRule (poObj) {
		cDebug.enter()

		if (!cCAExportedRule.is_valid_obj(poObj))
			throw new eCAException('import requires cCAExportedRule')

		const oRule = cCARuleBase64ImporterV1.makeRule(poObj.states[0].rule)
		oRule.neighbour_type = poObj.neighbour_type
		oRule.boredom_count = poObj.boredom_count

		cDebug.leave()
		return oRule
	}
}

// ###############################################################################
/**
 *
 *
 * @class cCARuleLifeImporter

 */
class cCARuleLifeImporter extends cCARuleMaker {
	/**
	 * @static
	 * @override
	 * @returns {cCARule}
	 */
	static makeRule (psInput) {
		cDebug.enter()

		let sBorn, sSurvive
		const aBorn = new Array(9)
		const aSurvive = new Array(9)

		if (psInput == null)
			throw new eCAException(' no rule to import')

		// validate rule and extract rule components
		let aMatches = psInput.match(/B(\d+)\/S(\d+)/i) // check for Bnnn/Snnn format
		if (aMatches == null) {
			aMatches = psInput.match(/S(\d+)\/B(\d+)/i) // check for Snnn/Bnnn format
			if (aMatches == null)
				throw new eCAException(psInput + ' is not a valid life notation - must be Bnnn/Snnn')

			sBorn = aMatches[2]
			sSurvive = aMatches[1]
		} else {
			sBorn = aMatches[1]
			sSurvive = aMatches[2]
		}

		cDebug.write(`${psInput} is a valid life notation BORN:${sBorn} Survive:${sSurvive}`)

		// populate importer arrays
		for (let iBorn = 0; iBorn < sBorn.length; iBorn++) {
			const iBornPos = parseInt(sBorn.charAt(iBorn))
			if (iBornPos < 1 || iBornPos > CA_NEIGHBOURS.maximum)
				throw new eCAException(`${iBornPos} is not a valid born count`)

			aBorn[iBornPos] = 1
		}

		for (let iSurvive = 0; iSurvive < sSurvive.length; iSurvive++) {
			const iSurvivePos = parseInt(sSurvive.charAt(iSurvive))
			if (iSurvivePos < 0 || iSurvivePos > CA_NEIGHBOURS.maximum)
				throw new eCAException(`${iSurvivePos} is not a valid survivor count`)

			aSurvive[iSurvivePos] = 1
		}

		// create  the rule
		const oRule = new cCARule()
		oRule.neighbour_type = CA_NEIGHBOURS.eightway
		oRule.has_state_transitions = false

		// populate the rule
		for (let i = 1; i <= CACONSTS.MAX_INPUTS; i++) {
			const iCentre = cCAIndexOps.get_value(
				i,
				CA_DIRECTIONS.centre
			)
			const iCount = cCAIndexOps.get_bit_count(i) - iCentre
			var iNewValue

			iNewValue = iCentre
			if (iCentre == 1) {
				// check whether cell survives
				if (aSurvive[iCount] != 1)
					iNewValue = 0
			} else
			// check whether cell is born
				if (aBorn[iCount] == 1)
					iNewValue = 1

			oRule.set_output(
				CA_STATES.default_state,
				i,
				iNewValue
			)
		}

		cDebug.leave()
		return oRule
	}
}

// ###############################################################################
/**
 *
 *
 * @class cCAModifierTypes

 */
class cCAModifierTypes {
	/**
	 *
	 * @static
	 * @type {{ at_least: { id: number; label: string; }; exactly: { id: number; label: string; }; at_most: { id: number; label: string; }; }}
	 */
	static verbs = {
		at_least: {
			id: 1, label: 'At least'
		},
		exactly: {
			id: 2, label: 'Exactly'
		},
		at_most: {
			id: 3, label: 'At Most'
		}
	}

	/**
	 *
	 * @static
	 * @type {{ one: { id: number; label: string; }; zero: { id: number; label: string; }; any: { id: number; label: string; }; }}
	 */
	static states = {
		one: {
			id: 1, label: '1'
		},
		zero: {
			id: 2, label: '0'
		},
		any: {
			id: 3, label: 'any'
		}
	}
}

/**
 *
 *
 * @class cCARuleModifier

 */

class cCARuleModifier {
	/**
	 *
	 * @static
	 * @param {*} poRule
	 * @param {*} piInState
	 * @param {*} piVerb
	 * @param {*} piCount
	 * @param {*} piOutState
	 * @returns {*}
	 */
	static modify_neighbours (poRule, piInState, piVerb, piCount, piOutState) {
		if (!cCommon.obj_is(
			poRule,
			'cCARule'
		))
			throw new eCAException('function requires cCARule')

		if (piCount < 1 || piCount > 8)
			throw new eCAException('invalid neighbour count')

		if (piOutState < 0 || piOutState > 1)
			throw new eCAException(`invalid output state : ${piOutState}`)

		for (let i = 1; i <= CACONSTS.MAX_INPUTS; i++) {
			const iCentre = cCAIndexOps.get_value(
				i,
				CA_DIRECTIONS.centre
			)
			// ---------------------------------------------------------------
			let bMatches = false
			switch (piInState) {
				case cCAModifierTypes.states.one.id:
					bMatches = iCentre == 1
					break

				case cCAModifierTypes.states.zero.id:
					bMatches = iCentre == 0
					break

				case cCAModifierTypes.states.any.id:
					bMatches = true
					break
			}

			if (!bMatches)
				continue

			// ---------------------------------------------------------------
			const iCount = cCAIndexOps.get_bit_count(i) - iCentre
			bMatches = false

			switch (piVerb) {
				case cCAModifierTypes.verbs.at_least.id:
					bMatches = iCount >= piCount
					break

				case cCAModifierTypes.verbs.exactly.id:
					bMatches = piCount == iCount
					break

				case cCAModifierTypes.verbs.at_most.id:
					bMatches = iCount <= piCount
					break

				default:
					throw new eCAException('invalid verb')
			}

			if (bMatches)
				poRule.set_output(
					CA_STATES.default_state,
					i,
					piOutState
				)

		}

		return poRule
	}
}
