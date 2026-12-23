import React, { Component } from 'react';
import { Tooltip, Menu, message } from 'antd';
import { getLocale } from 'Utils/cardlocale';
import { filterCardQuantity } from 'Utils/cardfilter';

import {
  CopyOutlined
} from '@ant-design/icons';

class DeckExportText extends Component {

  downloadTxtFile = async () => {
    const { deck } = this.props;

    let cards = filterCardQuantity(deck.cards);

    let text = "";

    cards.forEach((card) => {
      text += `${card.quantity} ${card.cardcode}\n`;
    })

    try {
      await navigator.clipboard.writeText(text);
      message.success("Deck copied to clipboard")
    } catch (err) {
      console.error('Failed to copy:', err);
    }
    return false;
    
  }

  render() {
    return (
      <Tooltip placement="left" title="Copy decklist to clipboard for ws-sim">
        <div onClick={this.downloadTxtFile}>
          <CopyOutlined /> Export for ws-sim
        </div>
      </Tooltip>
    );
  }
}

export default DeckExportText;