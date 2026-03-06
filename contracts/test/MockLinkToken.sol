// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

contract MockLinkToken {
    string public constant name = "ChainLink Token";
    string public constant symbol = "LINK";
    uint8 public constant decimals = 18;

    uint256 public totalSupply;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(
        address indexed owner,
        address indexed spender,
        uint256 value
    );

    constructor() {
        uint256 initial = 1_000_000 ether;
        totalSupply = initial;
        balanceOf[msg.sender] = initial;
        emit Transfer(address(0), msg.sender, initial);
    }

    function transfer(address to, uint256 value) external returns (bool) {
        require(
            balanceOf[msg.sender] >= value,
            "MockLINK: insufficient balance"
        );
        balanceOf[msg.sender] -= value;
        balanceOf[to] += value;
        emit Transfer(msg.sender, to, value);
        return true;
    }

    function approve(address spender, uint256 value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    function transferFrom(
        address from,
        address to,
        uint256 value
    ) external returns (bool) {
        require(balanceOf[from] >= value, "MockLINK: insufficient balance");
        require(
            allowance[from][msg.sender] >= value,
            "MockLINK: insufficient allowance"
        );
        allowance[from][msg.sender] -= value;
        balanceOf[from] -= value;
        balanceOf[to] += value;
        emit Transfer(from, to, value);
        return true;
    }

    function transferAndCall(
        address to,
        uint256 value,
        bytes calldata data
    ) external returns (bool) {
        require(
            balanceOf[msg.sender] >= value,
            "MockLINK: insufficient balance"
        );
        balanceOf[msg.sender] -= value;
        balanceOf[to] += value;
        emit Transfer(msg.sender, to, value);

        if (_isContract(to)) {
            (bool ok, ) = to.call(
                abi.encodeWithSignature(
                    "onTokenTransfer(address,uint256,bytes)",
                    msg.sender,
                    value,
                    data
                )
            );
            ok;
        }

        return true;
    }

    function _isContract(address account) private view returns (bool) {
        uint256 size;
        assembly {
            size := extcodesize(account)
        }
        return size > 0;
    }
}
