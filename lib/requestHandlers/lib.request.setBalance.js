'use strict';
var RequestMediaRenderer = require('../lib.base.requestMediaRenderer');
var Balance = require('../lib.balance');

/**
 * sets the balance of the speaker of a room, see #66. -100 is fully left, 100 fully right
 *
 * 'value' is a percentage from -100 to 100 (0 is the center). Instead of it the raw value of the speaker can be given
 * with 'raw' (-3072 to 3072). With 'relative=1' the value is added to the current balance. The speaker rounds the
 * value to the steps it supports, which depends on the model
 */
module.exports = class Request_SetBalance extends RequestMediaRenderer
{
    constructor()
    {
        super();
    }


    isAllowedForRoomRenderer()
    {
        return true;
    }

    isAllowedForVirtualRenderer()
    {
        return false;
    }

    isRoomScope()
    {
       return true;
    }


    useRelativeValue()
    {
        var relative = this.getQueryValue("relative", "");
        return relative !== "" && relative !== "0" && relative !== "false";
    }


    /**
     * reads a whole number from the query
     * @param {String} the name of the query parameter
     * @param {Number} the largest allowed value (the smallest is the negative of it)
     * @return {Number} the value, or null if the parameter is not given
     */
    getWholeNumber(_key, _max)
    {
        var text = this.getQueryValue(_key, "").toString().trim();
        if(text === "")
            return null;
        var value = parseInt(text);
        if(!/^[-+]?\d+$/.test(text) || value < -_max || value > _max)
            throw new Error("'" + _key + "' has to be a whole number from -" + _max + " to " + _max);
        return value;
    }


    async runAction(_resolve, _reject, _mediaRendererVirtual, _mediaRendererRoom, _roomUdn)
    {
        try
        {
            if(!_mediaRendererRoom)
                throw new Error("This request needs a room identifier!");

            // a relative change may go from one end to the other, so it may be twice as large
            var factor = this.useRelativeValue() ? 2 : 1;
            var percent = this.getWholeNumber("value", Balance.MAX_PERCENT * factor);
            var raw = this.getWholeNumber("raw", Balance.MAX_RAW * factor);

            if(percent !== null && raw !== null)
                throw new Error("Use either 'value' or 'raw', not both");
            if(percent === null && raw === null)
                throw new Error("This request needs the option value (or raw)");
            if(percent !== null)
                raw = Balance.percentToRaw(percent);

            if(this.useRelativeValue())
                raw = Balance.limitRaw(await Balance.getRaw(_mediaRendererRoom) + raw);

            _resolve(await Balance.setRaw(_mediaRendererRoom, raw));
        }
        catch(_exception)
        {
            _reject(_exception);
        }
    }
}
