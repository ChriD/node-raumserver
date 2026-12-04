'use strict'; 
var RequestSetVolume = require('./lib.request.setVolume');

module.exports = class Request_VolumeUp extends RequestSetVolume
{
    constructor()
    {
        super();
    }
    
    
    useRelativeValue()
    {
        return true;
    }


    /**
     * step by 1 if no 'value' parameter is given
     */
    defaultValue()
    {
        return 1;
    }


}