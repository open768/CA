// ###############################################################################
// # Others
// ###############################################################################
class cCARuleMaker {
	/**
	 * @abstract
	 * @static
	 * @returns {cCARule}
	 * @throws {Error} If not implemented by subclass.
	 */
	static makeRule () {
		throw new Error('Abstract method `makeRule()` must be implemented.')
	}
}

//* **************************************************************
class cCaIdentityRule extends cCARuleMaker {
	/**
	 * @static
	 * @override
	 * @returns {cCARule}
	 */
	static makeRule () {
		cDebug.enter()

		const oRule = new cCARule()
		oRule.neighbour_type = CA_NEIGHBOURS.eightway
		oRule.has_state_transitions = false

		for (let i = 1; i <= CACONSTS.MAX_INPUTS; i++) {
			const iCentre = cCAIndexOps.get_value(
				i,
				CA_DIRECTIONS.centre
			)
			oRule.set_output(
				CA_STATES.default_state,
				i,
				iCentre
			)
		}

		cDebug.leave()
		return oRule
	}
}

//* **************************************************************
class cCaRandomRule extends cCARuleMaker {
	/**
	 * @static
	 * @override
	 * @returns {cCARule}
	 */
	static makeRule () {
		cDebug.enter()

		const oRule = new cCARule()
		oRule.neighbour_type = CA_NEIGHBOURS.eightway
		oRule.has_state_transitions = false

		for (let i = 1; i <= CACONSTS.MAX_INPUTS; i++) {
			const iRnd = Math.floor(Math.random() * 1.99)
			oRule.set_output(
				CA_STATES.default_state,
				i,
				iRnd
			)
		}

		cDebug.leave()
		return oRule
	}
}

// ###############################################################################
class cCARuleWolfram1DImporter extends cCARuleMaker {
	/**
	 * @static
	 * @override
	 * @returns {cCARule}
	 */
	static makeRule (piRule) {
		cDebug.enter()

		if (isNaN(piRule))
			throw new eCAException('rule must be a number.')

		if (piRule < 1 || piRule > 256)
			throw new eCAException('rule must be between 1 and 256')

		// create an identity rule
		const oRule = cCaIdentityRule.makeRule()

		// create a wolfram lookup table
		const aWolfram = new Array(8)
		let i = 0
		while (piRule > 0) {
			aWolfram[i] = piRule && 1
			i++
			piRule >>>= 1
		}

		// make wolfram changes to the rule
		// when the middle row is empty apply the wolfram rule to the row above
		for (let iInput = 1; iInput <= CACONSTS.MAX_INPUTS; iInput++) {
			const iCentreBits = cCAIndexOps.get_centre_bits(iInput)
			if (iCentreBits == 0) {
				const iNorthBits = cCAIndexOps.get_north_bits(iInput)
				var iCentre
				if (iNorthBits == 0)
					iCentre = cCAIndexOps.get_value(
						iInput,
						CA_DIRECTIONS.centre
					)
				else
					iCentre = aWolfram[iNorthBits]

				oRule.set_output(
					CA_STATES.default_state,
					iInput,
					iCentre
				)
			}
		}

		cDebug.leave()
		return oRule
	}
}