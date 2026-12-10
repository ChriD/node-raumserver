'use strict';
var RequestMediaRenderer = require('../lib.base.requestMediaRenderer');
var Balance = require('../lib.balance');

/**
 * returns the balance of the speaker of a room, see #66. 'value' is the percentage from -100 to 100, 'Balance' the
 * raw value of the speaker (-3072 to 3072)
 */
module.exports = class Request_GetBalance extends RequestMediaRenderer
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


    runAction(_resolve, _reject, _mediaRendererVirtual, _mediaRendererRoom, _roomUdn)
    {
        if(!_mediaRendererRoom)
        {
            _reject(new Error("This request needs a room identifier!"));
            return;
        }

        Balance.getRaw(_mediaRendererRoom).then(function(_raw){
                _resolve({ "value" : Balance.rawToPercent(_raw), "Balance" : _raw });
            }).catch(function(_data){
                _reject(_data);
            });
    }
}
